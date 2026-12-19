import type { ContentLink, RouteKey } from '@/content/schema/common';
import { pathnames, routing, type AppLocale, type AppPathname } from '@/lib/i18n/routing';

/**
 * Content stores route keys, never URLs (docs/DECISIONS.md D-027). This table maps each key to
 * the internal pathname of the routing table; `insights` has no page yet, so it resolves to null
 * and callers do not render the link (CLAUDE.md rule 7: no dead links).
 */
const routeTable: Record<RouteKey, AppPathname | null> = {
  home: '/',
  'how-it-works': '/how-it-works',
  solutions: '/solutions',
  rentals: '/solutions/rentals',
  'construction-home-services': '/solutions/construction-home-services',
  'restaurants-bars': '/solutions/restaurants-bars',
  security: '/security',
  about: '/about',
  contact: '/contact',
  insights: null,
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  cookies: '/legal/cookies',
  'acceptable-use': '/legal/acceptable-use',
  disclosures: '/legal/disclosures',
  refunds: '/legal/refunds',
};

export type ContentHref = AppPathname | { pathname: AppPathname; hash: string };

export function routePath(route: RouteKey): AppPathname | null {
  return routeTable[route];
}

/** Href for a localized <Link>, or null when the destination does not exist yet. */
export function contentHref(link: Pick<ContentLink, 'route' | 'hash'>): ContentHref | null {
  const pathname = routeTable[link.route];
  if (!pathname) return null;
  return link.hash ? { pathname, hash: link.hash } : pathname;
}

/** External (browser) path of an internal pathname in a locale, e.g. "/es/como-funciona". */
export function externalPath(pathname: AppPathname, locale: AppLocale): string {
  const path = pathnames[pathname][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

const internalKeys = Object.keys(pathnames) as AppPathname[];

/**
 * Localizes a site-relative href written in Markdown (legal documents, FAQ answers): accepts the
 * English path, the Spanish path with or without "/es", and keeps the hash. Unknown paths are
 * returned unchanged.
 */
export function localizeSitePath(href: string, locale: AppLocale): string {
  const [rawPath = '', hash] = href.split('#');
  const path = rawPath.replace(/\/+$/, '') || '/';
  const bare = path === '/es' ? '/' : path.startsWith('/es/') ? path.slice(3) : path;
  const match = internalKeys.find((key) =>
    routing.locales.some((candidate) => pathnames[key][candidate] === bare),
  );
  if (!match) return href;
  const localized = externalPath(match, locale);
  return hash ? `${localized}#${hash}` : localized;
}
