import type { Metadata } from 'next';
import type { SeoEntry, SeoRouteKey } from '@/content/schema/seo';
import type { SiteSettingsData } from '@/content/schema/settings';
import { routing, type AppLocale } from '@/lib/i18n/routing';
import { alwaysNoindex, languageAlternates, ogImagePath, ogLocales, pageUrl } from './routes';
import { absoluteUrl, isPreviewDeployment, siteOrigin } from './site';

export interface PageMetadataOptions {
  /** Home uses an absolute title (no "| Walle" suffix). */
  absoluteTitle?: boolean;
  /** Forces noindex regardless of the stored entry (e.g. Thank you). */
  noindex?: boolean;
}

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** Public URL of an object in the `media` bucket (admin-uploaded OG image), or null. */
export function mediaPublicUrl(
  path: string,
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL,
): string | null {
  const base = supabaseUrl?.trim().replace(/\/$/, '');
  if (!base || !/^https:\/\//.test(base)) return null;
  const clean = path.replace(/^\/+/, '');
  if (!clean || clean.includes('..')) return null;
  return `${base}/storage/v1/object/public/media/${clean.split('/').map(encodeURIComponent).join('/')}`;
}

/** Search-engine verification tags from `site_settings.verification` (only the ones set). */
export function verificationMetadata(settings: SiteSettingsData): Metadata['verification'] {
  const { google, bing, meta } = settings.verification;
  const other: Record<string, string> = {};
  if (bing) other['msvalidate.01'] = bing;
  if (meta) other['facebook-domain-verification'] = meta;
  if (!google && Object.keys(other).length === 0) return undefined;
  return { ...(google ? { google } : {}), ...(Object.keys(other).length ? { other } : {}) };
}

export interface BuildMetadataInput {
  key: SeoRouteKey;
  locale: AppLocale;
  seo: SeoEntry;
  siteName: string;
  ogAlt: string;
  options?: PageMetadataOptions;
  origin?: string;
  preview?: boolean;
  verification?: Metadata['verification'];
  supabaseUrl?: string;
}

/**
 * Pure builder (unit-tested): title, description, canonical, hreflang (en, es, x-default → EN),
 * Open Graph, Twitter card and robots. Previews are always noindex, nofollow.
 */
export function buildPageMetadata({
  key,
  locale,
  seo,
  siteName,
  ogAlt,
  options = {},
  origin = siteOrigin(),
  preview = isPreviewDeployment(),
  verification,
  supabaseUrl,
}: BuildMetadataInput): Metadata {
  const noindex = preview || options.noindex || seo.noindex || alwaysNoindex.includes(key);
  const url = pageUrl(key, locale, origin);
  const canonical = seo.canonical ?? url;
  const fullTitle = options.absoluteTitle ? seo.title : `${seo.title} | ${siteName}`;

  const uploaded = seo.ogImagePath ? mediaPublicUrl(seo.ogImagePath, supabaseUrl) : null;
  const image = uploaded
    ? { url: uploaded, alt: fullTitle }
    : {
        url: absoluteUrl(ogImagePath(key, locale), origin),
        ...OG_IMAGE_SIZE,
        alt: ogAlt,
        type: 'image/png',
      };

  return {
    metadataBase: new URL(origin),
    title: options.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    alternates: { canonical, languages: languageAlternates(key, origin) },
    openGraph: {
      type: 'website',
      siteName,
      locale: ogLocales[locale],
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => ogLocales[l]),
      url: canonical,
      title: fullTitle,
      description: seo.description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description: seo.description,
      images: [{ url: image.url, alt: image.alt }],
    },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    ...(verification ? { verification } : {}),
  };
}
