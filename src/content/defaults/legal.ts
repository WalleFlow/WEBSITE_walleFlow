import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ContentLocale } from '@/content/schema/common';
import type { LegalDocKey } from '@/content/schema/legal';

/**
 * Literal paths (one per file) so Next's output file tracing ships the Markdown
 * with the server functions that may need it as a fallback at runtime.
 */
const legalFiles: Record<ContentLocale, Record<LegalDocKey, string>> = {
  en: {
    terms: path.join(process.cwd(), 'src/content/defaults/legal/en/terms.md'),
    privacy: path.join(process.cwd(), 'src/content/defaults/legal/en/privacy.md'),
    cookies: path.join(process.cwd(), 'src/content/defaults/legal/en/cookies.md'),
    'acceptable-use': path.join(process.cwd(), 'src/content/defaults/legal/en/acceptable-use.md'),
    disclosures: path.join(process.cwd(), 'src/content/defaults/legal/en/disclosures.md'),
    refunds: path.join(process.cwd(), 'src/content/defaults/legal/en/refunds.md'),
  },
  es: {
    terms: path.join(process.cwd(), 'src/content/defaults/legal/es/terms.md'),
    privacy: path.join(process.cwd(), 'src/content/defaults/legal/es/privacy.md'),
    cookies: path.join(process.cwd(), 'src/content/defaults/legal/es/cookies.md'),
    'acceptable-use': path.join(process.cwd(), 'src/content/defaults/legal/es/acceptable-use.md'),
    disclosures: path.join(process.cwd(), 'src/content/defaults/legal/es/disclosures.md'),
    refunds: path.join(process.cwd(), 'src/content/defaults/legal/es/refunds.md'),
  },
};

/** Markdown body of the default legal document (version and date in `legal/index.json`). */
export async function readDefaultLegalMarkdown(
  doc: LegalDocKey,
  locale: ContentLocale,
): Promise<string> {
  return readFile(legalFiles[locale][doc], 'utf8');
}
