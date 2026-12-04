import { z } from 'zod';
import { contentLocales } from '@/content/schema/common';
import { contentPages, getSectionSchema, sectionSchemas, type ContentPage } from '@/content/schema/sections';
import { pathnames, routing, type AppLocale, type AppPathname } from '@/lib/i18n/routing';

export const contentPageSchema = z.enum(contentPages as [ContentPage, ...ContentPage[]]);

export function isSectionOf(page: ContentPage, section: string): boolean {
  return Object.hasOwn(sectionSchemas[page], section);
}

/** Validates `{ page, section, en, es }` against the section's own schema in both languages. */
export const sectionPayloadSchema = z
  .object({ page: contentPageSchema, section: z.string().max(64), en: z.unknown(), es: z.unknown() })
  .superRefine((value, ctx) => {
    if (!isSectionOf(value.page, value.section)) {
      ctx.addIssue({ code: 'custom', path: ['section'], message: 'unknown_section' });
      return;
    }
    const schema = getSectionSchema(value.page, value.section as never);
    for (const locale of contentLocales) {
      const parsed = schema.safeParse(value[locale]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) ctx.addIssue({ ...issue, path: [locale, ...issue.path] } as never);
      }
    }
  })
  .transform((value) => {
    const schema = getSectionSchema(value.page, value.section as never);
    return {
      page: value.page,
      section: value.section,
      en: schema.parse(value.en) as Record<string, unknown>,
      es: schema.parse(value.es) as Record<string, unknown>,
    };
  });

export const sectionRefSchema = z
  .object({ page: contentPageSchema, section: z.string().max(64) })
  .refine((value) => isSectionOf(value.page, value.section), { path: ['section'] });

/** Public route shown when previewing a content page. */
const previewRoute: Record<ContentPage, AppPathname | null> = {
  global: '/',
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
  'not-found': null,
  footer: '/',
};

/** Localized public URL path of a route key (EN without prefix, ES under /es). */
export function publicPath(locale: AppLocale, route: AppPathname): string {
  const path = pathnames[route][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

/** Path to open for a preview; the 404 page is previewed through a URL that does not exist. */
export function previewPathFor(page: ContentPage, locale: AppLocale): string {
  const route = previewRoute[page];
  if (!route) return locale === 'en' ? '/preview-not-found' : '/es/vista-previa-no-encontrada';
  return publicPath(locale, route);
}
