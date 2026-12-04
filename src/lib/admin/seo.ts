import { z } from 'zod';
import { seoRouteKeySchema } from '@/content/schema/seo';

const seoLocale = z.object({
  title: z.string().trim().min(1).max(60),
  description: z.string().trim().min(1).max(155),
  noindex: z.boolean(),
  canonical: z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(500)]),
  ogImagePath: z.union([z.literal(''), z.string().regex(/^[0-9a-f-]{36}\.(png|jpg|webp|avif)$/)]),
});

export const seoFormSchema = z.object({ route: seoRouteKeySchema, en: seoLocale, es: seoLocale });
export type SeoFormInput = z.infer<typeof seoFormSchema>;

const sourcePath = z
  .string()
  .trim()
  .max(500)
  .regex(/^\/[A-Za-z0-9\-._~/%]*$/)
  .refine((s) => !s.includes('//') && !/^\/(admin|api|_next)(\/|$)/.test(s) && s !== '/');
const destination = z
  .string()
  .trim()
  .max(2000)
  .refine((d) => (/^\/[A-Za-z0-9\-._~/%?=&#]*$/.test(d) && !d.startsWith('//')) || /^https:\/\/[^\s]+$/.test(d));

export const redirectFormSchema = z.object({ source: sourcePath, destination, permanent: z.boolean() });
export type RedirectFormInput = z.infer<typeof redirectFormSchema>;
export const redirectToggleSchema = z.object({ id: z.uuid(), isActive: z.boolean() });
export const redirectIdSchema = z.object({ id: z.uuid() });
