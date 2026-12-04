import { pathnames, routing, type AppLocale, type AppPathname } from '../../src/lib/i18n/routing';

export const routeKeys = Object.keys(pathnames) as AppPathname[];

export function externalPath(locale: AppLocale, key: AppPathname): string {
  const path = pathnames[key][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** Every public URL in both languages, plus a localized 404 per language. */
export const allPaths: { locale: AppLocale; path: string }[] = [
  ...routing.locales.flatMap((locale) =>
    routeKeys.map((key) => ({ locale, path: externalPath(locale, key) })),
  ),
  { locale: 'en', path: '/this/does/not-exist' },
  { locale: 'es', path: '/es/esta/no-existe' },
];

export const other = (locale: AppLocale): AppLocale => (locale === 'en' ? 'es' : 'en');
