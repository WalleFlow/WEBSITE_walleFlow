import type { ContentLocale } from '@/content/schema/common';
import type { LegalDocKey } from '@/content/schema/legal';
import type { ContentPage } from '@/content/schema/sections';

/**
 * Cache tags. Every fetcher tags its requests; admin mutations (phase 6) call
 * `revalidateTag(tag, 'max')` (or `updateTag` inside Server Actions) with the same
 * builders so only the affected pages are regenerated.
 */
export const cacheTags = {
  content: (page: ContentPage, locale: ContentLocale) => `content:${page}:${locale}`,
  faqs: (locale: ContentLocale) => `faqs:${locale}`,
  seo: () => 'seo',
  settings: () => 'settings',
  legal: (doc: LegalDocKey, locale: ContentLocale) => `legal:${doc}:${locale}`,
  posts: (locale: ContentLocale) => `posts:${locale}`,
  /** Campaign landings (`/lp/[slug]`, phase 5). */
  landings: (locale: ContentLocale) => `landings:${locale}`,
  /** Admin-managed redirects (applied by the proxy, phase 7). */
  redirects: () => 'redirects',
} as const;
