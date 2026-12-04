import { hasLocale } from 'next-intl';
import { seoRouteKeySchema } from '@/content/schema/seo';
import { getSettings } from '@/lib/content';
import { routing } from '@/lib/i18n/routing';
import { getPageHeadline } from '@/lib/seo/headline';
import { renderOgImage } from '@/lib/seo/og-image';
import { seoRoutePaths } from '@/lib/seo/routes';

/*
 * Generated Open Graph images: `/og/{locale}/{routeKey}.png` (docs/05, docs/DECISIONS.md D-103).
 * One route handler instead of an `opengraph-image` file per segment so `seo_pages.og_image_path`
 * (an image uploaded in the admin) can replace it from the metadata. Prerendered at build time and
 * refreshed with the content tags.
 */

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    Object.keys(seoRoutePaths).map((key) => ({ locale, file: `${key}.png` })),
  );
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string; file: string }> },
) {
  const { locale: rawLocale, file } = await params;
  const key = seoRouteKeySchema.safeParse(file.replace(/\.png$/, ''));
  if (!hasLocale(routing.locales, rawLocale) || !key.success || !file.endsWith('.png')) {
    return new Response('Not found', { status: 404 });
  }
  const locale = rawLocale;

  const [headline, settings] = await Promise.all([
    getPageHeadline(key.data, locale),
    getSettings(),
  ]);
  return renderOgImage({ headline, logotype: settings.siteName });
}
