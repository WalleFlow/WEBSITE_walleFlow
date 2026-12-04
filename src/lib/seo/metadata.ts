import type { Metadata } from 'next';
import { getDefaultPage, type PageKey } from '@/content/defaults';
import type { AppLocale } from '@/lib/i18n/routing';

interface PageMetadataOptions {
  /** Home uses an absolute title (no "| Walle" suffix). */
  absoluteTitle?: boolean;
  noindex?: boolean;
}

export function pageMetadata(
  locale: AppLocale,
  key: PageKey,
  options: PageMetadataOptions = {},
): Metadata {
  const { seo } = getDefaultPage(locale, key);

  return {
    title: options.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    ...(options.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
