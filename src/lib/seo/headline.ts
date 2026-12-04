import type { SeoRouteKey } from '@/content/schema/seo';
import { getLegalTitle } from '@/content/defaults/content';
import { getSection } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { isLegalDoc } from '@/lib/routes';

/**
 * Headline of a page (its H1, with the content's `\n` line breaks) for the Open Graph image and
 * its alt text. Legal pages use the document name. Falls back to the defaults like every fetcher.
 */
export async function getPageHeadline(key: SeoRouteKey, locale: AppLocale): Promise<string> {
  if (isLegalDoc(key)) return getLegalTitle(key, locale);
  const hero = await getSection(key, 'hero', locale);
  return hero.title;
}

/** One-line version of a headline (alt text, plain-text outputs). */
export function flattenHeadline(headline: string): string {
  return headline.replace(/\s*\n\s*/g, ' ').trim();
}
