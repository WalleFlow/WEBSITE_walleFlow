import type { MetadataRoute } from 'next';
import { absoluteUrl, siteOrigin } from './site';

/** Paths crawlers must skip (docs/05). Thank-you pages are noindex by metadata as well. */
export const DISALLOWED_PATHS = [
  '/admin',
  '/api/',
  '/lp/',
  '/es/lp/',
  '/thank-you',
  '/es/gracias',
] as const;

/** Production: allow all but the private paths; previews: disallow everything. */
export function buildRobots(preview: boolean, origin: string = siteOrigin()): MetadataRoute.Robots {
  if (preview) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...DISALLOWED_PATHS] },
    sitemap: absoluteUrl('/sitemap.xml', origin),
  };
}
