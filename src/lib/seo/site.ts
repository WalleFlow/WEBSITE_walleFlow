/**
 * Site origin and deployment environment for SEO. Pure functions over `process.env`, so they
 * can be unit-tested and used from route handlers, metadata and the proxy alike.
 */

const LOCAL_FALLBACK = 'http://localhost:3000';

/**
 * Canonical origin (no trailing slash) from `NEXT_PUBLIC_SITE_URL`. When unset, the deployment's
 * own host on Vercel (`VERCEL_URL`, previews) and localhost elsewhere.
 */
export function siteOrigin(env: Record<string, string | undefined> = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    const vercelHost = env.VERCEL_URL?.trim();
    return vercelHost && /^[a-z0-9.-]+$/i.test(vercelHost) ? `https://${vercelHost}` : LOCAL_FALLBACK;
  }
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return LOCAL_FALLBACK;
    return url.origin;
  } catch {
    return LOCAL_FALLBACK;
  }
}

/** Absolute URL of a site path (`/es/seguridad` → `https://…/es/seguridad`). */
export function absoluteUrl(path: string, origin: string = siteOrigin()): string {
  if (path === '/' || path === '') return `${origin}/`;
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Vercel preview deployment. Gated strictly on `VERCEL_ENV === 'preview'`: production and any
 * local run (`next start`, VERCEL_ENV undefined) behave like production, so Lighthouse SEO and
 * the e2e suite see the real robots rules (docs/DECISIONS.md D-100).
 */
export function isPreviewDeployment(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.VERCEL_ENV === 'preview';
}
