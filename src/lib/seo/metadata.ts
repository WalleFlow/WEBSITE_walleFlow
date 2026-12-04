import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { SeoRouteKey } from '@/content/schema/seo';
import { getSeo, getSettings } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import {
  buildPageMetadata,
  verificationMetadata,
  type PageMetadataOptions,
} from './build-metadata';
import { flattenHeadline, getPageHeadline } from './headline';

/** Metadata of a public page from `seo_pages` (defaults when the DB is unavailable). */
export async function pageMetadata(
  locale: AppLocale,
  key: SeoRouteKey,
  options: PageMetadataOptions = {},
): Promise<Metadata> {
  const [seo, settings, headline, t] = await Promise.all([
    getSeo(key, locale),
    getSettings(),
    getPageHeadline(key, locale),
    getTranslations({ locale, namespace: 'seo' }),
  ]);
  const siteName = settings.siteName;
  return buildPageMetadata({
    key,
    locale,
    seo,
    siteName,
    ogAlt: t('ogAlt', { headline: flattenHeadline(headline), siteName }),
    options,
    verification: key === 'home' ? verificationMetadata(settings) : undefined,
  });
}
