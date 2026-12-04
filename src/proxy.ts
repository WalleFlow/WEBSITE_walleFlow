import { createServerClient } from '@supabase/ssr';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { decideAdminRedirect, isAdminPath } from '@/lib/auth/admin-routing';
import { sessionCookieOptions } from '@/lib/auth/cookies';
import { decideRootRedirect, LOCALE_COOKIE } from '@/lib/i18n/detect';
import { routing } from '@/lib/i18n/routing';
import {
  buildAdminCsp,
  buildCsp,
  cspHeaderName,
  generateNonce,
  type CspOptions,
} from '@/lib/security/csp';
import { getProxyTrackingSettings } from '@/lib/security/csp-settings';
import { findRedirect } from '@/lib/seo/redirects';
import { siteOrigin } from '@/lib/seo/site';
import { TEST_OVERRIDE_COOKIE, testOverridesAllowed } from '@/lib/tracking/config';
import { GEO_COOKIE, normalizeCountry } from '@/lib/tracking/consent';
import { applyTrackingOverride } from '@/lib/tracking/test-override';
import { readPublicSupabaseEnv } from '@/lib/validation/env';

const handleI18nRouting = createMiddleware(routing);

/** Header the nonce is exposed under to Server Components (`headers().get(NONCE_HEADER)`). */
const NONCE_HEADER = 'x-nonce';

function cspOptions(nonce: string): CspOptions {
  return {
    dev: process.env.NODE_ENV !== 'production',
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? null,
    turnstile: Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()),
    nonce,
  };
}

/**
 * Puts the policy on the REQUEST (Next reads the nonce from the request's CSP header while
 * rendering and stamps it on its own scripts; `x-nonce` serves our Server Components) and on the
 * response. Request headers set here reach the render because every response that renders is
 * created with `{ request }` (admin) or copies `request.headers` (next-intl's rewrite/next).
 * Incoming values of these headers are always overwritten, so a client cannot choose the nonce.
 */
function applyCspToRequest(request: NextRequest, policy: string, nonce: string): string {
  const name = cspHeaderName(process.env.CSP_REPORT_ONLY);
  request.headers.delete('content-security-policy');
  request.headers.delete('content-security-policy-report-only');
  request.headers.set(name, policy);
  request.headers.set(NONCE_HEADER, nonce);
  return name;
}

/**
 * Public pages: the enforced, nonce-based CSP built from the active integrations (phase 9,
 * D-130) and, in US opt-out mode only, the `walle_geo` session cookie with the visitor's country
 * (`x-vercel-ip-country`), which the consent layer reads in the browser. Settings come from a
 * 60 s in-memory cache; the e2e override cookie is honoured only in test builds.
 */
async function publicResponse(request: NextRequest): Promise<NextResponse> {
  let tracking = await getProxyTrackingSettings();
  if (testOverridesAllowed()) {
    tracking = applyTrackingOverride(tracking, request.cookies.get(TEST_OVERRIDE_COOKIE)?.value);
  }
  const nonce = generateNonce();
  const policy = buildCsp(tracking, cspOptions(nonce));
  const headerName = applyCspToRequest(request, policy, nonce);
  const response = handleI18nRouting(request);
  response.headers.set(headerName, policy);

  const current = request.cookies.get(GEO_COOKIE)?.value;
  if (tracking.consentMode === 'us-opt-out') {
    const country = normalizeCountry(request.headers.get('x-vercel-ip-country'));
    if (country && country !== current) {
      response.cookies.set(GEO_COOKIE, country, {
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        httpOnly: false,
      });
    }
  } else if (current !== undefined) {
    response.cookies.delete(GEO_COOKIE);
  }
  return response;
}

const adminHeaders: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'private, no-store',
};

/**
 * `/admin/**`: refreshes the Supabase session cookies and redirects requests without a
 * session to the login (and `aal1` sessions to MFA). Only an extra layer: the protected
 * layout and every Server Action / Route Handler verify again with `requireStaff`.
 */
async function adminProxy(request: NextRequest): Promise<NextResponse> {
  // Stricter policy in the admin: no third party except Supabase and Turnstile.
  const nonce = generateNonce();
  const policy = buildAdminCsp(cspOptions(nonce));
  const headerName = applyCspToRequest(request, policy, nonce);
  let response = NextResponse.next({ request });
  const cookieHeaders: Record<string, string> = {};
  let userId: string | null = null;
  let aal: string | null = null;

  const env = readPublicSupabaseEnv();
  if (env) {
    const supabase = createServerClient(env.url, env.publishableKey, {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          Object.assign(cookieHeaders, headers);
        },
      },
    });
    try {
      const { data } = await supabase.auth.getClaims();
      const claims = data?.claims;
      if (claims && typeof claims.sub === 'string') {
        userId = claims.sub;
        aal = typeof claims.aal === 'string' ? claims.aal : null;
      }
    } catch {
      userId = null;
    }
  }

  const target = decideAdminRedirect(request.nextUrl.pathname, { userId, aal });
  if (target) {
    const redirect = NextResponse.redirect(new URL(target, request.url), 307);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    response = redirect;
  }
  for (const [key, value] of Object.entries({ ...adminHeaders, ...cookieHeaders })) {
    response.headers.set(key, value);
  }
  response.headers.set(headerName, policy);
  return response;
}

/**
 * Typical vulnerability-scan paths (docs/06). Answered here with an empty 404 so they never
 * reach rendering, the redirect lookup or the database. Paths with a file extension
 * (`/.env.bak`, `/xmlrpc.php`) skip the proxy and already get the static 404.
 */
const SCANNER_PATH =
  /^\/(?:wp-admin|wp-login|wp-content|wp-includes|wp-json|wordpress|phpmyadmin|pma|cgi-bin|actuator|server-status|vendor|\.env|\.git|\.aws|\.ssh|\.svn)(?:\/|$)/i;

export default async function proxy(request: NextRequest) {
  if (SCANNER_PATH.test(request.nextUrl.pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: { 'Cache-Control': 'public, max-age=3600', 'X-Robots-Tag': 'noindex' },
    });
  }

  if (isAdminPath(request.nextUrl.pathname)) return adminProxy(request);

  // --- Phase 7 (SEO): admin-managed redirects (`redirects` table), exact path, before i18n.
  // Cached 60 s, never throws; destinations validated in src/lib/seo/redirects.ts.
  const redirect = await findRedirect(request.nextUrl.pathname, siteOrigin());
  if (redirect) {
    return NextResponse.redirect(new URL(redirect.destination, request.url), redirect.status);
  }
  // --- End phase 7 block.

  const target = decideRootRedirect({
    pathname: request.nextUrl.pathname,
    cookieLocale: request.cookies.get(LOCALE_COOKIE)?.value,
    userAgent: request.headers.get('user-agent'),
    acceptLanguage: request.headers.get('accept-language'),
  });

  if (target) {
    const url = request.nextUrl.clone();
    url.pathname = target;
    const response = NextResponse.redirect(url, 307);
    // The decision depends on these request headers; keep shared caches honest.
    response.headers.set('Vary', 'Accept-Language, Cookie, User-Agent');
    return response;
  }

  return publicResponse(request);
}

export const config = {
  // Skip /api, Next internals, Vercel internals, special routes and any file with an extension
  // (those get the static `default-src 'none'` policy from next.config.ts).
  // /admin goes through the proxy (session refresh + redirect) but never through next-intl.
  // Router prefetches are NOT skipped (unlike the generic Next CSP guide): next-intl must rewrite
  // them to the internal [locale] path, and generating a nonce costs microseconds.
  matcher: [
    '/((?!api(?:/|$)|_next|_vercel|[.]well-known|sitemap[.]xml|robots[.]txt|manifest[.]webmanifest|llms[.]txt|.*[.].*).*)',
  ],
};
