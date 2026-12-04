/**
 * Pure decision logic for the first-visit locale redirect (docs/01-arquitectura.md).
 * Redirects happen only on "/", only for non-bots, and only toward Spanish.
 */

export const LOCALE_COOKIE = 'NEXT_LOCALE';

const BOT_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|adsbot|feedfetcher|facebookexternalhit|facebot|embedly|preview|headless|lighthouse|pagespeed|pingdom|uptime|monitor|inspectiontool|google-read-aloud|storebot|apis-google|yandex|baidu|duckduck|bingpreview|applebot|ia_archiver|whatsapp|telegram|slack|discord|twitter|linkedin/i;

export interface RootRedirectInput {
  pathname: string;
  cookieLocale?: string | null;
  userAgent?: string | null;
  acceptLanguage?: string | null;
}

export function isBot(userAgent: string | null | undefined): boolean {
  // A missing user agent is not a real browser; never redirect it.
  if (!userAgent || userAgent.trim() === '') return true;
  return BOT_PATTERN.test(userAgent);
}

/** Returns the preferred supported language ("en" | "es") from an Accept-Language header. */
export function preferredLanguage(acceptLanguage: string | null | undefined): 'en' | 'es' | null {
  if (!acceptLanguage) return null;

  let best: { lang: 'en' | 'es'; q: number } | null = null;

  for (const part of acceptLanguage.split(',')) {
    const [rawTag, ...params] = part.trim().split(';');
    const tag = rawTag?.trim().toLowerCase();
    if (!tag) continue;

    const primary = tag.split('-')[0];
    if (primary !== 'en' && primary !== 'es') continue;

    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split('=');
      if (key?.trim().toLowerCase() === 'q') {
        const parsed = Number.parseFloat(value ?? '');
        q = Number.isNaN(parsed) ? 0 : parsed;
      }
    }
    if (q <= 0) continue;

    // Strictly greater: on ties the language listed first wins.
    if (!best || q > best.q) best = { lang: primary, q };
  }

  return best?.lang ?? null;
}

/** Returns the path to redirect to ("/es"), or null when the request must not be redirected. */
export function decideRootRedirect(input: RootRedirectInput): '/es' | null {
  if (input.pathname !== '/') return null;

  if (input.cookieLocale) {
    return input.cookieLocale === 'es' ? '/es' : null;
  }

  if (isBot(input.userAgent)) return null;

  return preferredLanguage(input.acceptLanguage) === 'es' ? '/es' : null;
}
