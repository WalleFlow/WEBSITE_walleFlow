import type { AppLocale } from '@/lib/i18n/routing';
import en from './en.json';
import es from './es.json';

export { settings } from './settings';

export type PageKey = keyof typeof en.pages;

export interface PageContent {
  title: string;
  lead?: string;
  seo: { title: string; description: string };
}

const catalogs: Record<AppLocale, Record<PageKey, PageContent>> = {
  en: en.pages,
  es: es.pages,
};

/** Default (fallback) content for a page. Phase 2 layers Supabase content on top of this. */
export function getDefaultPage(locale: AppLocale, key: PageKey): PageContent {
  return catalogs[locale][key];
}

export const pageKeys = Object.keys(en.pages) as PageKey[];
