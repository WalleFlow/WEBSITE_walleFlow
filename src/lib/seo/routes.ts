import type { SeoRouteKey } from '@/content/schema/seo';
import { localizedPath, routing, type AppLocale, type AppPathname } from '@/lib/i18n/routing';
import { absoluteUrl, siteOrigin } from './site';

/** Route table of every page with an SEO entry (`seo_pages.route_key` → internal pathname). */
export const seoRoutePaths = {
  home: '/',
  'how-it-works': '/how-it-works',
  solutions: '/solutions',
  rentals: '/solutions/rentals',
  'construction-home-services': '/solutions/construction-home-services',
  'restaurants-bars': '/solutions/restaurants-bars',
  security: '/security',
  about: '/about',
  contact: '/contact',
  'thank-you': '/thank-you',
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  cookies: '/legal/cookies',
  'acceptable-use': '/legal/acceptable-use',
  disclosures: '/legal/disclosures',
  refunds: '/legal/refunds',
} as const satisfies Record<SeoRouteKey, AppPathname>;

/** Pages that are never indexed, whatever `seo_pages.noindex` says (docs/01). */
export const alwaysNoindex: readonly SeoRouteKey[] = ['thank-you'];

/** Indexable pages, in sitemap / llms.txt order. */
export const indexableRouteKeys = (Object.keys(seoRoutePaths) as SeoRouteKey[]).filter(
  (key) => !alwaysNoindex.includes(key),
);

export const legalRouteKeys = [
  'terms',
  'privacy',
  'cookies',
  'acceptable-use',
  'disclosures',
  'refunds',
] as const;
export const solutionRouteKeys = [
  'rentals',
  'construction-home-services',
  'restaurants-bars',
] as const;

/** Open Graph locale per site locale (US market). */
export const ogLocales: Record<AppLocale, string> = { en: 'en_US', es: 'es_US' };

/** Absolute URL of a page in a locale. */
export function pageUrl(
  key: SeoRouteKey,
  locale: AppLocale,
  origin: string = siteOrigin(),
): string {
  return absoluteUrl(localizedPath(locale, seoRoutePaths[key]), origin);
}

/** hreflang map of a page: every locale plus `x-default` → the default locale (EN). */
export function languageAlternates(
  key: SeoRouteKey,
  origin: string = siteOrigin(),
): Record<AppLocale | 'x-default', string> {
  const entries = routing.locales.map((locale) => [locale, pageUrl(key, locale, origin)] as const);
  return {
    ...(Object.fromEntries(entries) as Record<AppLocale, string>),
    'x-default': pageUrl(key, routing.defaultLocale, origin),
  };
}

/** Path of the generated Open Graph image of a page (`/og/es/rentals.png`). */
export function ogImagePath(key: SeoRouteKey, locale: AppLocale): string {
  return `/og/${locale}/${key}.png`;
}
