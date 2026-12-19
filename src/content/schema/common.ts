import { z } from 'zod';

/** Locales stored in the database (`locale` columns). */
export const contentLocales = ['en', 'es'] as const;
export const localeSchema = z.enum(contentLocales);
export type ContentLocale = z.infer<typeof localeSchema>;

/** Plain single-line or multi-line text. Titles may contain `\n` line breaks. */
export const text = (max = 600) => z.string().trim().min(1).max(max);
/** Optional free text that may be empty. */
export const optionalText = (max = 600) => z.string().trim().max(max);

/**
 * Internal destinations a CTA or link can point to. Keys, not URLs: pages resolve
 * them with the localized routing table, so a link never breaks when a path changes.
 */
export const routeKeys = [
  'home',
  'how-it-works',
  'solutions',
  'rentals',
  'construction-home-services',
  'restaurants-bars',
  'security',
  'about',
  'contact',
  'insights',
  'terms',
  'privacy',
  'cookies',
  'acceptable-use',
  'disclosures',
  'refunds',
] as const;
export const routeKeySchema = z.enum(routeKeys);
export type RouteKey = z.infer<typeof routeKeySchema>;

export const linkSchema = z.object({
  label: text(80),
  route: routeKeySchema,
  /** Optional in-page anchor without `#`, e.g. `faq`. */
  hash: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});
export type ContentLink = z.infer<typeof linkSchema>;

/** A titled paragraph: rendered as a bold lead-in followed by the body. */
export const itemSchema = z.object({
  title: text(160),
  body: text(800),
});
export type ContentItem = z.infer<typeof itemSchema>;

/** Same as `itemSchema` but the body is optional (e.g. a one-line belief). */
export const titledLineSchema = z.object({
  title: text(160),
  body: optionalText(800).optional(),
});

export const heroSchema = z.object({
  title: text(200),
  lead: text(600),
});
export type HeroContent = z.infer<typeof heroSchema>;

/** Markdown body stored in the database; rendered sanitized (rehype-sanitize). */
export const markdownSchema = z.string().min(1).max(200_000);
