import type { MetadataRoute } from 'next';
import { buildRobots } from '@/lib/seo/robots';
import { isPreviewDeployment } from '@/lib/seo/site';

/** `/robots.txt` (docs/05). On Vercel previews (`VERCEL_ENV === 'preview'`): `Disallow: /`. */
export default function robots(): MetadataRoute.Robots {
  return buildRobots(isPreviewDeployment());
}
