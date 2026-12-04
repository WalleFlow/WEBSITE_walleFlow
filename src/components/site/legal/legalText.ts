import type { SiteSettingsData } from '@/content/schema/settings';

/** Replaces the settings placeholders of a legal document ({{legalName}}, {{address}}, emails). */
export function fillPlaceholders(markdown: string, settings: SiteSettingsData): string {
  const values: Record<string, string> = {
    legalName: settings.legalName,
    address: settings.address.text,
    emailGeneral: settings.emails.general,
    emailPrivacy: settings.emails.privacy,
    emailSecurity: settings.emails.security,
    siteName: settings.siteName,
  };
  return markdown.replace(
    /\{\{\s*([A-Za-z]+)\s*\}\}/g,
    (match, key: string) => values[key] ?? match,
  );
}

/** Heading text without inline Markdown (emphasis, code, links). */
export function plainHeading(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim();
}

/** URL-safe id from a heading (accents removed), e.g. "Quiénes somos" → "quienes-somos". */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

export interface TocEntry {
  id: string;
  title: string;
}

/** Table of contents from the "## " headings, with unique ids in document order. */
export function tableOfContents(markdown: string): TocEntry[] {
  const seen = new Map<string, number>();
  const entries: TocEntry[] = [];
  for (const match of markdown.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)) {
    const title = plainHeading(match[1] ?? '');
    const base = slugify(title);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    entries.push({ id: count === 0 ? base : `${base}-${count + 1}`, title });
  }
  return entries;
}
