import { z } from 'zod';
import {
  headlineVariantsSchema,
  landingContentSchema,
  landingFormVariantSchema,
  landingSlugSchema,
  landingVerticals,
} from '@/content/schema/landing';
import { translationKeySchema } from './faqs';

export const landingSharedSchema = z.object({
  internalName: z.string().trim().min(1).max(200),
  vertical: z.enum(['none', ...landingVerticals]),
  formVariant: landingFormVariantSchema,
  isPublished: z.boolean(),
  noindex: z.boolean(),
});

export const landingLocaleSchema = z.object({
  slug: landingSlugSchema,
  content: landingContentSchema,
  variants: headlineVariantsSchema,
});

export const landingFormSchema = z.object({
  translationKey: translationKeySchema.nullable(),
  shared: landingSharedSchema,
  en: landingLocaleSchema,
  es: landingLocaleSchema,
});
export type LandingFormInput = z.infer<typeof landingFormSchema>;
