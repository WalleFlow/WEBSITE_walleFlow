import { z } from 'zod';
import { itemSchema, text } from './common';

/**
 * Campaign landing (`landing_pages`, one row per locale; rendered at /lp/[slug] in
 * phase 5). Copy follows docs/05: ad-matched headline (variant chosen with `?v=` among
 * the ones defined here, never free text from the URL), subheadline, three benefits.
 */
export const landingVerticals = ['rentals', 'construction-home-services', 'restaurants-bars'] as const;
export const landingVerticalSchema = z.enum(landingVerticals);

/** `default` = short form (name, email, company, business type, volume); `full` adds phone and message. */
export const landingFormVariants = ['default', 'full'] as const;
export const landingFormVariantSchema = z.enum(landingFormVariants);

export const landingSlugSchema = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

export const landingContentSchema = z.object({
  headline: text(120),
  subheadline: text(300),
  benefits: z.array(itemSchema).length(3),
  ctaLabel: text(40),
});
export type LandingContent = z.infer<typeof landingContentSchema>;

export const headlineVariantSchema = z.object({
  /** Value of `?v=` (lowercase letters, digits, dashes). */
  key: z.string().regex(/^[a-z0-9-]{1,20}$/),
  headline: text(120),
});
export const headlineVariantsSchema = z.array(headlineVariantSchema).max(5);
export type HeadlineVariant = z.infer<typeof headlineVariantSchema>;
