/*
 * Attribution capture (docs/05 · Atribución; contract D-042). Cookie `walle_attr` (first party,
 * 90 days): URI-encoded JSON `{ first, last }` whose keys are `leads` column names, plus
 * `landing_page` (entry path; ignored by the lead pipeline). Written ONLY with analytics or
 * marketing consent (plan phase 5). The first touch is kept forever; the last touch is replaced
 * on every visit that arrives with campaign/click parameters or from another site.
 */

/**
 * Lead columns filled from attribution and their max lengths. Mirrors
 * src/lib/validation/lead-attribution.ts (kept separate so this client module does not pull zod
 * into every page; tests/unit/tracking-attribution.test.ts checks both stay in sync).
 */
export const attributionLimits = {
  utm_source: 200,
  utm_medium: 200,
  utm_campaign: 200,
  utm_term: 200,
  utm_content: 200,
  gclid: 500,
  gbraid: 500,
  wbraid: 500,
  fbclid: 500,
  fbc: 500,
  fbp: 500,
  ttclid: 500,
  li_fat_id: 500,
  referrer: 2000,
} as const;
export type AttributionKey = keyof typeof attributionLimits;
export type Attribution = Partial<Record<AttributionKey, string>>;
export const attributionKeys = Object.keys(attributionLimits) as AttributionKey[];

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;

export function pickAttribution(source: unknown): Attribution {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  const record = source as Record<string, unknown>;
  const result: Attribution = {};
  for (const key of attributionKeys) {
    const value = record[key];
    if (typeof value !== 'string') continue;
    const text = value.replace(CONTROL_CHARS, '').trim().slice(0, attributionLimits[key]);
    if (text) result[key] = text;
  }
  return result;
}

export const ATTR_COOKIE = 'walle_attr';
export const ATTR_MAX_AGE = 90 * 24 * 60 * 60; // seconds

/** URL parameters captured as-is (a subset of the lead columns). */
export const urlParamKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'ttclid',
  'li_fat_id',
] as const;

export type Touch = Attribution & { landing_page?: string };

export interface AttributionCookie {
  first: Touch;
  last: Touch;
}

export interface TouchInput {
  url: string;
  referrer: string;
  now: number;
}

function cleanPath(pathname: string): string {
  return pathname.slice(0, 500);
}

/** Referrer only when it is another site (internal navigation is not a source). */
export function externalReferrer(referrer: string, currentUrl: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const ref = new URL(referrer);
    const current = new URL(currentUrl);
    if (ref.host === current.host) return undefined;
    if (ref.protocol !== 'https:' && ref.protocol !== 'http:') return undefined;
    // Keep origin + path only: query strings of other sites may carry personal data.
    return `${ref.origin}${ref.pathname}`.slice(0, attributionLimits.referrer);
  } catch {
    return undefined;
  }
}

/** The touch described by the current URL, or `null` when the visit carries no signal. */
export function touchFromUrl({ url, referrer, now }: TouchInput): Touch | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const raw: Record<string, string> = {};
  for (const key of urlParamKeys) {
    const value = parsed.searchParams.get(key);
    if (value) raw[key] = value;
  }
  const ref = externalReferrer(referrer, url);
  if (ref) raw.referrer = ref;
  const touch: Touch = pickAttribution(raw);
  if (Object.keys(touch).length === 0) return null;
  // Meta click ID → `fbc` in the format the pixel itself uses (fb.1.<ms>.<fbclid>).
  if (touch.fbclid && !touch.fbc)
    touch.fbc = `fb.1.${Math.floor(now)}.${touch.fbclid}`.slice(0, attributionLimits.fbc);
  touch.landing_page = cleanPath(parsed.pathname);
  return touch;
}

function pickTouch(source: unknown): Touch {
  const touch: Touch = pickAttribution(source);
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    const page = (source as Record<string, unknown>).landing_page;
    if (typeof page === 'string' && page.startsWith('/')) touch.landing_page = cleanPath(page);
  }
  return touch;
}

export function parseAttributionCookie(raw: string | undefined): AttributionCookie | null {
  if (!raw || raw.length > 8192) return null;
  try {
    const value: unknown = JSON.parse(decodeURIComponent(raw));
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (!('first' in record) && !('last' in record)) {
      const flat = pickTouch(record);
      return Object.keys(flat).length > 0 ? { first: flat, last: flat } : null;
    }
    const first = pickTouch(record.first);
    const last = pickTouch(record.last);
    if (Object.keys(first).length === 0 && Object.keys(last).length === 0) return null;
    return {
      first: Object.keys(first).length > 0 ? first : last,
      last: Object.keys(last).length > 0 ? last : first,
    };
  } catch {
    return null;
  }
}

/**
 * New cookie value for this visit, or `null` when nothing changes.
 * - No cookie yet: first = last = this touch (a direct visit records just the entry page).
 * - Cookie present and the visit carries parameters or an external referrer: replace `last`.
 */
export function nextAttribution(
  current: AttributionCookie | null,
  input: TouchInput,
): AttributionCookie | null {
  const touch = touchFromUrl(input);
  if (!current) {
    let parsedPath = '/';
    try {
      parsedPath = new URL(input.url).pathname;
    } catch {
      // keep "/"
    }
    const entry: Touch = touch ?? { landing_page: cleanPath(parsedPath) };
    return { first: entry, last: entry };
  }
  if (!touch) return null;
  return { first: current.first, last: touch };
}

export function serializeAttribution(value: AttributionCookie): string {
  const encoded = encodeURIComponent(JSON.stringify(value));
  if (encoded.length <= 3800) return encoded;
  // Stay under the 4 KB cookie limit: drop the long referrers first.
  const slim: AttributionCookie = {
    first: { ...value.first, referrer: undefined },
    last: { ...value.last, referrer: undefined },
  };
  return encodeURIComponent(JSON.stringify(slim));
}
