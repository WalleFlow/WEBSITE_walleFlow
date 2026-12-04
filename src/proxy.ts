import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { decideRootRedirect, LOCALE_COOKIE } from '@/lib/i18n/detect';
import { routing } from '@/lib/i18n/routing';

const handleI18nRouting = createMiddleware(routing);

export default function proxy(request: NextRequest) {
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
  // Skip /admin, /api, Next internals, Vercel internals, special routes and any file with an extension.
  matcher: [
    '/((?!admin(?:/|$)|api(?:/|$)|_next|_vercel|[.]well-known|sitemap[.]xml|robots[.]txt|manifest[.]webmanifest|llms[.]txt|.*[.].*).*)',
  ],
};
