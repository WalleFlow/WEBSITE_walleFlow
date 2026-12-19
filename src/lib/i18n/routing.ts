import { defineRouting } from 'next-intl/routing';

/**
 * Route table. Internal pathnames (keys) are English; external pathnames are localized.
 * Every route is static, so dynamic segments such as [slug] and [doc] always receive the
 * internal key (e.g. "rentals", "terms"). Source of truth: docs/01-arquitectura.md.
 */
export const pathnames = {
  '/': { en: '/', es: '/' },
  '/how-it-works': { en: '/how-it-works', es: '/como-funciona' },
  '/solutions': { en: '/solutions', es: '/soluciones' },
  '/solutions/rentals': { en: '/solutions/rentals', es: '/soluciones/alquileres' },
  '/solutions/construction-home-services': {
    en: '/solutions/construction-home-services',
    es: '/soluciones/construccion-y-servicios',
  },
  '/solutions/restaurants-bars': {
    en: '/solutions/restaurants-bars',
    es: '/soluciones/restaurantes-y-bares',
  },
  '/security': { en: '/security', es: '/seguridad' },
  '/about': { en: '/about', es: '/nosotros' },
  '/contact': { en: '/contact', es: '/contacto' },
  '/legal/terms': { en: '/legal/terms', es: '/legal/terminos' },
  '/legal/privacy': { en: '/legal/privacy', es: '/legal/privacidad' },
  '/legal/cookies': { en: '/legal/cookies', es: '/legal/cookies' },
  '/legal/acceptable-use': { en: '/legal/acceptable-use', es: '/legal/uso-aceptable' },
  '/legal/disclosures': { en: '/legal/disclosures', es: '/legal/divulgaciones' },
  '/legal/refunds': { en: '/legal/refunds', es: '/legal/reembolsos' },
  '/thank-you': { en: '/thank-you', es: '/gracias' },
} as const;

export const routing = defineRouting({
  locales: ['en', 'es'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // Detection is done in src/proxy.ts (root only); next-intl must not redirect on its own.
  localeDetection: false,
  pathnames,
});

export type AppLocale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof pathnames;

/**
 * Campaign landings (docs/01: `/lp/[slug]` · `/es/lp/[slug]`, noindex by default). Kept out of
 * `pathnames` on purpose: that table lists the static pages that the route tests, the link
 * checker and the sitemap iterate, and a `[slug]` template is not a URL. next-intl serves an
 * unlisted path unchanged, and the external path is identical in both languages.
 */
export const campaignPathnames = {
  '/lp/[slug]': { en: '/lp/[slug]', es: '/lp/[slug]' },
} as const;

/** Browser path of a campaign landing, e.g. `/lp/boat-deposits` or `/es/lp/depositos-botes`. */
export function landingPath(locale: AppLocale, slug: string): string {
  const path = campaignPathnames['/lp/[slug]'][locale].replace('[slug]', encodeURIComponent(slug));
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}

/** Browser path of a static page in a locale, e.g. `/es/gracias`. */
export function localizedPath(locale: AppLocale, pathname: AppPathname): string {
  const path = pathnames[pathname][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}
