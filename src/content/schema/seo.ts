import { z } from 'zod';
import { localeSchema } from './common';

/** Route keys with their own SEO entry (`seo_pages.route_key`). */
export const seoRouteKeys = [
  'home',
  'how-it-works',
  'solutions',
  'rentals',
  'construction-home-services',
  'restaurants-bars',
  'security',
  'about',
  'contact',
  'thank-you',
  'terms',
  'privacy',
  'cookies',
  'acceptable-use',
  'disclosures',
  'refunds',
] as const;
export const seoRouteKeySchema = z.enum(seoRouteKeys);
export type SeoRouteKey = z.infer<typeof seoRouteKeySchema>;

/** docs/03: titles <= 60 characters, descriptions <= 155. */
export const seoEntrySchema = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(155),
  noindex: z.boolean(),
  /** Absolute canonical URL override; null = the page's own URL. */
  canonical: z.url({ protocol: /^https$/ }).nullable(),
  /** Path inside the `media` bucket; null = the generated Open Graph image. */
  ogImagePath: z.string().max(500).nullable(),
});
export type SeoEntry = z.infer<typeof seoEntrySchema>;

/** Shape of `src/content/defaults/seo.json`. */
export const seoDefaultsSchema = z.record(
  localeSchema,
  z.record(seoRouteKeySchema, seoEntrySchema),
);
export type SeoDefaults = z.infer<typeof seoDefaultsSchema>;
