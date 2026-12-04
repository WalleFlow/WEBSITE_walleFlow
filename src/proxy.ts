import { createServerClient } from '@supabase/ssr';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { decideAdminRedirect, isAdminPath } from '@/lib/auth/admin-routing';
import { sessionCookieOptions } from '@/lib/auth/cookies';
import { decideRootRedirect, LOCALE_COOKIE } from '@/lib/i18n/detect';
import { routing } from '@/lib/i18n/routing';
import { readPublicSupabaseEnv } from '@/lib/validation/env';

const handleI18nRouting = createMiddleware(routing);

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
  return response;
}

export default async function proxy(request: NextRequest) {
  if (isAdminPath(request.nextUrl.pathname)) return adminProxy(request);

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

  return handleI18nRouting(request);
}

export const config = {
  // Skip /api, Next internals, Vercel internals, special routes and any file with an extension.
  // /admin goes through the proxy (session refresh + redirect) but never through next-intl.
  matcher: [
    '/((?!api(?:/|$)|_next|_vercel|[.]well-known|sitemap[.]xml|robots[.]txt|manifest[.]webmanifest|llms[.]txt|.*[.].*).*)',
  ],
};
