import { z } from 'zod';
import { legalDocKeySchema } from '@/content/schema/legal';

export const legalPublishSchema = z.object({
  docKey: legalDocKeySchema,
  locale: z.enum(['en', 'es']),
  version: z.string().trim().min(1).max(20).regex(/^[0-9A-Za-z.\-]+$/),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bodyMd: z.string().min(1).max(200_000),
});
export type LegalPublishInput = z.infer<typeof legalPublishSchema>;

/** Suggests the next minor version: "1.0" → "1.1", "2" → "3", otherwise empty. */
export function nextVersion(current: string | null | undefined): string {
  if (!current) return '1.0';
  const match = /^(\d+)(?:\.(\d+))?$/.exec(current);
  if (!match) return '';
  return match[2] !== undefined ? `${match[1]}.${Number(match[2]) + 1}` : String(Number(match[1]) + 1);
}
