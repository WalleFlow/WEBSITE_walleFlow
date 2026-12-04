import 'server-only';
import { updateTag } from 'next/cache';
import { contentLocales } from '@/content/schema/common';
import { legalDocKeys } from '@/content/schema/legal';
import { contentPages } from '@/content/schema/sections';
import { cacheTags } from '@/lib/content/tags';

/** Expires the given cache tags now (Server Actions only: read-your-own-writes). */
export function expireTags(tags: readonly string[]): void {
  for (const tag of new Set(tags)) updateTag(tag);
}

/** Every tag used by the public fetchers ("Revalidar todo"). */
export function allPublicTags(): string[] {
  const tags: string[] = [cacheTags.seo(), cacheTags.settings(), cacheTags.redirects()];
  for (const locale of contentLocales) {
    for (const page of contentPages) tags.push(cacheTags.content(page, locale));
    for (const doc of legalDocKeys) tags.push(cacheTags.legal(doc, locale));
    tags.push(cacheTags.faqs(locale), cacheTags.posts(locale), cacheTags.landings(locale));
  }
  return tags;
}
