import { z } from 'zod';
import { faqPages } from '@/content/schema/faq';

const faqText = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(5000),
});

export const translationKeySchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(100);

export const faqFormSchema = z.object({
  translationKey: translationKeySchema.nullable(),
  en: faqText,
  es: faqText,
  isPublished: z.boolean(),
  showOnHome: z.boolean(),
  pages: z.array(z.enum(faqPages)).max(faqPages.length),
});
export type FaqFormInput = z.infer<typeof faqFormSchema>;

export const faqOrderSchema = z.object({ keys: z.array(translationKeySchema).min(1).max(500) });
export const faqKeySchema = z.object({ translationKey: translationKeySchema });

/** URL-safe key from a title, plus a short random suffix to avoid collisions. */
export function slugKey(title: string, suffix: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return [base || 'item', suffix].join('-');
}
