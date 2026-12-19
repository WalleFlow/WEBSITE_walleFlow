import { z } from 'zod';
import { localeSchema, markdownSchema, text } from './common';

export const legalDocKeys = [
  'terms',
  'privacy',
  'cookies',
  'acceptable-use',
  'disclosures',
  'refunds',
] as const;
export const legalDocKeySchema = z.enum(legalDocKeys);
export type LegalDocKey = z.infer<typeof legalDocKeySchema>;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** A legal document as the site consumes it (current version, one locale). */
export const legalDocumentSchema = z.object({
  docKey: legalDocKeySchema,
  locale: localeSchema,
  title: text(120),
  version: text(20),
  effectiveDate: isoDate,
  bodyMd: markdownSchema,
});
export type LegalDocument = z.infer<typeof legalDocumentSchema>;

/** Shape of `src/content/defaults/legal/index.json`. */
export const legalIndexSchema = z.object({
  version: text(20),
  effectiveDate: isoDate,
  documents: z
    .array(
      z.object({
        key: legalDocKeySchema,
        title: z.object({ en: text(120), es: text(120) }),
        summary: z.object({ en: text(400), es: text(400) }),
        /** Per-document override of the top-level version (a document added later). */
        version: text(20).optional(),
        /** Per-document override of the top-level effective date. */
        effectiveDate: isoDate.optional(),
      }),
    )
    .length(legalDocKeys.length),
});
export type LegalIndex = z.infer<typeof legalIndexSchema>;
