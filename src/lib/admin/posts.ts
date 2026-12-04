import { z } from 'zod';
import { translationKeySchema } from './faqs';

export const postStatuses = ['draft', 'scheduled', 'published'] as const;

const mediaPath = z.union([z.literal(''), z.string().regex(/^[0-9a-f-]{36}\.(png|jpg|webp|avif)$/)]);

export const postLocaleSchema = z
  .object({
    enabled: z.boolean(),
    title: z.string().trim().max(200),
    slug: z.string().trim().max(120),
    excerpt: z.string().trim().max(500),
    bodyMd: z.string().max(100_000),
    coverPath: mediaPath,
    coverAlt: z.string().trim().max(300),
    tags: z.string().max(1200),
    authorName: z.string().trim().max(120),
    status: z.enum(postStatuses),
    /** `YYYY-MM-DDTHH:mm` (datetime-local, Miami time) or empty. */
    publishedAt: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)]),
    seoTitle: z.string().trim().max(70),
    seoDescription: z.string().trim().max(200),
    ogImagePath: mediaPath,
  })
  .superRefine((value, ctx) => {
    if (!value.enabled) return;
    if (!value.title) ctx.addIssue({ code: 'custom', path: ['title'], message: 'required' });
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(value.slug)) ctx.addIssue({ code: 'custom', path: ['slug'], message: 'slug' });
    if (!value.bodyMd.trim()) ctx.addIssue({ code: 'custom', path: ['bodyMd'], message: 'required' });
    if (!value.authorName) ctx.addIssue({ code: 'custom', path: ['authorName'], message: 'required' });
    if (value.status !== 'draft' && !value.publishedAt) ctx.addIssue({ code: 'custom', path: ['publishedAt'], message: 'date' });
    if (value.coverPath && !value.coverAlt) ctx.addIssue({ code: 'custom', path: ['coverAlt'], message: 'coverAlt' });
  });
export type PostLocaleInput = z.infer<typeof postLocaleSchema>;

export const postFormSchema = z
  .object({ translationKey: translationKeySchema.nullable(), en: postLocaleSchema, es: postLocaleSchema })
  .refine((v) => v.en.enabled || v.es.enabled, { path: ['en', 'enabled'], message: 'atLeastOne' });
export type PostFormInput = z.infer<typeof postFormSchema>;

export function parseTags(raw: string): string[] {
  return [...new Set(raw.split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 20).map((t) => t.slice(0, 60));
}

/** Converts a Miami wall-clock time (`YYYY-MM-DDTHH:mm`) to an ISO instant. */
export function miamiLocalToIso(local: string): string {
  const [datePart, timePart] = local.split('T') as [string, string];
  const [y, m, d] = datePart.split('-').map(Number) as [number, number, number];
  const [hh, mm] = timePart.split(':').map(Number) as [number, number];
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  // Offset of America/New_York at that instant (handles daylight saving time).
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(guess));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess + (guess - asUtc)).toISOString();
}

/** ISO instant → Miami wall-clock `YYYY-MM-DDTHH:mm` for datetime-local inputs. */
export function isoToMiamiLocal(iso: string | null): string {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}
