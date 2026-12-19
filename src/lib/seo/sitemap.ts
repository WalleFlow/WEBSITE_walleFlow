import type { MetadataRoute } from 'next';
import type { SeoRouteKey } from '@/content/schema/seo';
import { contentPages, type ContentPage } from '@/content/schema/sections';
import { getLegalDefaultMeta } from '@/content/defaults/content';
import { cacheTags } from '@/lib/content';
import { routing, type AppLocale } from '@/lib/i18n/routing';
import { isLegalDoc, legalDocs } from '@/lib/routes';
import { createPublicClient } from '@/lib/supabase/public';
import { indexableRouteKeys, languageAlternates, pageUrl } from './routes';
import { siteOrigin } from './site';

/** Per page and locale: last real change and whether the team marked it noindex. */
export interface PageState {
  lastModified?: Date;
  noindex: boolean;
}

export type PageStates = Partial<Record<`${SeoRouteKey}:${AppLocale}`, PageState>>;

function later(a: Date | undefined, b: Date | undefined): Date | undefined {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

function toDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Pure builder (unit-tested): one entry per indexable page and locale, each with the hreflang
 * alternates (en, es, x-default). Pages marked noindex are left out (in that locale).
 */
export function buildSitemap(
  states: PageStates,
  origin: string = siteOrigin(),
): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const key of indexableRouteKeys) {
    for (const locale of routing.locales) {
      const state = states[`${key}:${locale}`];
      if (state?.noindex) continue;
      const fallback = isLegalDoc(key) ? toDate(getLegalDefaultMeta(key).effectiveDate) : undefined;
      const lastModified = state?.lastModified ?? fallback;
      entries.push({
        url: pageUrl(key, locale, origin),
        ...(lastModified ? { lastModified } : {}),
        alternates: { languages: languageAlternates(key, origin) },
      });
    }
  }
  return entries;
}

/**
 * Real `lastModified` and `noindex` from the database (published rows only, publishable key).
 * Returns `{}` when Supabase is missing or failing: the sitemap then lists every page.
 */
export async function fetchPageStates(): Promise<PageStates> {
  const tags = [
    cacheTags.seo(),
    ...routing.locales.flatMap((locale) => [
      ...contentPages.map((page) => cacheTags.content(page, locale)),
      ...legalDocs.map((doc) => cacheTags.legal(doc, locale)),
    ]),
  ];
  const client = createPublicClient({ tags });
  if (!client) return {};
  const states: PageStates = {};
  const touch = (key: string, locale: string, date: Date | undefined, noindex?: boolean) => {
    if (!(routing.locales as readonly string[]).includes(locale)) return;
    const id = `${key}:${locale}` as keyof PageStates;
    const current = states[id] ?? { noindex: false };
    states[id] = {
      lastModified: later(current.lastModified, date),
      noindex: current.noindex || Boolean(noindex),
    };
  };
  try {
    const [seo, sections, legal] = await Promise.all([
      client.from('seo_pages').select('route_key, locale, noindex, updated_at'),
      client.from('content_sections').select('page, locale, updated_at').eq('status', 'published'),
      client
        .from('legal_documents')
        .select('doc_key, locale, effective_date, updated_at')
        .eq('is_current', true),
    ]);
    for (const row of seo.data ?? [])
      touch(row.route_key, row.locale, toDate(row.updated_at), row.noindex);
    for (const row of sections.data ?? []) {
      if ((contentPages as readonly string[]).includes(row.page)) {
        touch(row.page as ContentPage, row.locale, toDate(row.updated_at));
      }
    }
    for (const row of legal.data ?? []) {
      touch(row.doc_key, row.locale, later(toDate(row.effective_date), toDate(row.updated_at)));
    }
  } catch {
    return states;
  }
  return states;
}
