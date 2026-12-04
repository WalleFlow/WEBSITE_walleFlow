import type { MetadataRoute } from 'next';
import { buildSitemap, fetchPageStates } from '@/lib/seo/sitemap';

/**
 * `/sitemap.xml`: every indexable page in EN and ES with hreflang alternates and the real
 * last-modified date (docs/05). No thank-you, landings (`/lp/*`), admin or API. Insights joins
 * when the public route exists and has published articles.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(await fetchPageStates());
}
