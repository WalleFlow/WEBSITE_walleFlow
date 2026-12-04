import { z } from 'zod';
import { localeSchema, text } from './common';

/** Pages (besides Home and How it works) that can list a FAQ. */
export const faqPages = ['rentals', 'construction-home-services', 'restaurants-bars'] as const;
export const faqPageSchema = z.enum(faqPages);
export type FaqPage = z.infer<typeof faqPageSchema>;

export const faqTextSchema = z.object({
  question: text(300),
  /** Markdown answer, rendered sanitized. */
  answer: text(5000),
});

/** A FAQ as the site consumes it (one locale). */
export const faqSchema = z.object({
  translationKey: text(100),
  locale: localeSchema,
  question: text(300),
  answer: text(5000),
  sort: z.number().int(),
  showOnHome: z.boolean(),
  pages: z.array(faqPageSchema),
});
export type Faq = z.infer<typeof faqSchema>;

/** Shape of `src/content/defaults/faqs.json`: both languages of one FAQ together. */
export const faqDefaultSchema = z.object({
  translationKey: text(100),
  sort: z.number().int(),
  showOnHome: z.boolean(),
  pages: z.array(faqPageSchema),
  en: faqTextSchema,
  es: faqTextSchema,
});
export const faqDefaultsSchema = z.array(faqDefaultSchema).min(1);
export type FaqDefault = z.infer<typeof faqDefaultSchema>;

/** Filters accepted by `getFaqs`. */
export type FaqFilter = { scope: 'all' } | { scope: 'home' } | { scope: 'page'; page: FaqPage };
