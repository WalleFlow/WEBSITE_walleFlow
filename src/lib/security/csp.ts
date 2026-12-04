import { activeIds, type IntegrationKey, type TrackingSettings } from '@/lib/tracking/config';

/*
 * Content-Security-Policy (docs/06 · Cabeceras; D-089, D-130…D-135). Built per request by
 * src/proxy.ts and ENFORCED (`Content-Security-Policy`) with a per-request nonce:
 *
 *   script-src 'self' 'nonce-…' 'strict-dynamic' [+ https allowlist of the active integrations]
 *
 * Modern browsers honour only the nonce and 'strict-dynamic' (scripts created by an already
 * trusted script are trusted too: Next chunks, the tracking loaders, Turnstile). The https
 * allowlist is a fallback for browsers without 'strict-dynamic' and is ignored by the rest.
 * Every integration contributes only the hosts it needs, and only while it is switched on with a
 * valid ID. With GTM active the other integrations are configured inside GTM, so their hosts are
 * still needed and still come from their own switches.
 *
 * Pure functions: no env access here (the proxy passes the options), unit-tested in
 * tests/unit/csp.test.ts. Every source that reaches the header goes through `safeSource`, so no
 * `;`, whitespace, quote, comma or control character can be injected from settings or env.
 */

type Directive = 'script-src' | 'img-src' | 'connect-src' | 'frame-src';
type HostTable = Partial<Record<Directive, readonly string[]>>;

/** Hosts per integration (vendor CSP guides). */
export const integrationHosts: Record<IntegrationKey, HostTable> = {
  gtm: {
    'script-src': ['https://www.googletagmanager.com'],
    'img-src': ['https://www.googletagmanager.com'],
    'connect-src': ['https://www.googletagmanager.com'],
    'frame-src': ['https://www.googletagmanager.com'],
  },
  ga4: {
    'script-src': ['https://www.googletagmanager.com'],
    'img-src': ['https://*.google-analytics.com', 'https://*.googletagmanager.com'],
    'connect-src': [
      'https://*.google-analytics.com',
      'https://*.analytics.google.com',
      'https://*.googletagmanager.com',
    ],
  },
  googleAds: {
    'script-src': [
      'https://www.googletagmanager.com',
      'https://www.googleadservices.com',
      'https://googleads.g.doubleclick.net',
    ],
    'img-src': [
      'https://googleads.g.doubleclick.net',
      'https://www.googleadservices.com',
      'https://www.google.com',
    ],
    'connect-src': [
      'https://googleads.g.doubleclick.net',
      'https://www.googleadservices.com',
      'https://www.google.com',
    ],
    'frame-src': ['https://td.doubleclick.net', 'https://www.googletagmanager.com'],
  },
  metaPixel: {
    'script-src': ['https://connect.facebook.net'],
    'img-src': ['https://www.facebook.com'],
    'connect-src': ['https://www.facebook.com', 'https://connect.facebook.net'],
  },
  tiktok: {
    'script-src': ['https://analytics.tiktok.com'],
    'img-src': ['https://analytics.tiktok.com'],
    'connect-src': ['https://analytics.tiktok.com', 'https://analytics-ipv6.tiktokw.us'],
  },
  linkedin: {
    'script-src': ['https://snap.licdn.com'],
    'img-src': ['https://px.ads.linkedin.com'],
    'connect-src': ['https://px.ads.linkedin.com'],
  },
  clarity: {
    'script-src': ['https://www.clarity.ms', 'https://*.clarity.ms'],
    'img-src': ['https://*.clarity.ms', 'https://c.bing.com'],
    'connect-src': ['https://*.clarity.ms', 'https://c.bing.com'],
  },
};

/** Cloudflare Turnstile (lead form, admin login), when its site key is configured. */
export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';

export interface CspOptions {
  /** `NODE_ENV !== 'production'`: React needs 'unsafe-eval' in development only. */
  dev: boolean;
  /** NEXT_PUBLIC_SUPABASE_URL (Storage images, and the admin's Storage uploads). */
  supabaseUrl?: string | null;
  /** Turnstile is configured (NEXT_PUBLIC_TURNSTILE_SITE_KEY). */
  turnstile: boolean;
  /** Per-request nonce from `generateNonce()`. Invalid values are dropped (never interpolated). */
  nonce: string;
}

/* ------------------------------------------------------------------ Validation ------------- */

const KEYWORDS = new Set([
  "'self'",
  "'none'",
  "'strict-dynamic'",
  "'unsafe-eval'",
  "'unsafe-inline'",
  'data:',
  'blob:',
]);

/**
 * Scheme + host (optionally a leading `*.` wildcard label) + optional port, nothing else: no
 * path, query, quotes, `;`, `,`, whitespace or control characters can reach the header.
 */
const HOST_SOURCE = /^https?:\/\/(\*\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*(?::\d{1,5})?$/;

/** Base64 / base64url, 16–128 chars (what Next's nonce parser accepts, bounded). */
const NONCE = /^[A-Za-z0-9+/_-]{16,128}={0,2}$/;

export function isValidNonce(nonce: string): boolean {
  return NONCE.test(nonce);
}

/** A source expression safe to put in the header, or null. */
export function safeSource(source: string): string | null {
  if (KEYWORDS.has(source)) return source;
  if (source.startsWith("'nonce-") && source.endsWith("'")) {
    return isValidNonce(source.slice(7, -1)) ? source : null;
  }
  return HOST_SOURCE.test(source) ? source : null;
}

/** 128 random bits, base64 (Web Crypto: works in the proxy and in tests). */
export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function originOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return safeSource(parsed.origin);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ Assembly --------------- */

type Directives = Record<string, Set<string>>;

function serialize(directives: Directives): string {
  return Object.entries(directives)
    .map(([name, values]) => {
      const safe = [...values].map(safeSource).filter((value): value is string => value !== null);
      return safe.length > 0 ? `${name} ${safe.join(' ')}` : name;
    })
    .join('; ');
}

function base(options: CspOptions) {
  const supabase = originOf(options.supabaseUrl);
  const script = new Set(["'self'"]);
  if (isValidNonce(options.nonce)) script.add(`'nonce-${options.nonce}'`);
  script.add("'strict-dynamic'");
  if (options.dev) script.add("'unsafe-eval'");
  const img = new Set(["'self'", 'data:', 'blob:', ...(supabase ? [supabase] : [])]);
  const connect = new Set(["'self'", ...(supabase ? [supabase] : [])]);
  const frame = new Set<string>();
  if (options.turnstile) {
    script.add(TURNSTILE_ORIGIN);
    frame.add(TURNSTILE_ORIGIN);
  }
  return { script, img, connect, frame };
}

function assemble(parts: ReturnType<typeof base>, options: CspOptions): string {
  const directives: Directives = {
    'default-src': new Set(["'self'"]),
    'script-src': parts.script,
    // Styles keep 'unsafe-inline' (D-131): React/Motion render inline `style` attributes during SSR
    // and Motion/Turnstile inject <style> elements without a nonce. Script injection is what the
    // nonce protects; style injection cannot run code.
    'style-src': new Set(["'self'", "'unsafe-inline'"]),
    'img-src': parts.img,
    'font-src': new Set(["'self'"]),
    'connect-src': parts.connect,
    'frame-src': parts.frame.size > 0 ? parts.frame : new Set(["'none'"]),
    'manifest-src': new Set(["'self'"]),
    'object-src': new Set(["'none'"]),
    'base-uri': new Set(["'self'"]),
    'form-action': new Set(["'self'"]),
    'frame-ancestors': new Set(["'none'"]),
  };
  // Not in development: `next dev` is served over plain http.
  if (!options.dev) directives['upgrade-insecure-requests'] = new Set();
  return serialize(directives);
}

/** Public pages: base policy plus the hosts of every active integration. */
export function buildCsp(tracking: TrackingSettings, options: CspOptions): string {
  const parts = base(options);
  const ids = activeIds(tracking);
  for (const key of Object.keys(ids) as IntegrationKey[]) {
    const hosts = integrationHosts[key];
    for (const host of hosts['script-src'] ?? []) parts.script.add(host);
    for (const host of hosts['img-src'] ?? []) parts.img.add(host);
    for (const host of hosts['connect-src'] ?? []) parts.connect.add(host);
    for (const host of hosts['frame-src'] ?? []) parts.frame.add(host);
  }
  return assemble(parts, options);
}

/** `/admin`: no third party at all except Supabase and Turnstile. */
export function buildAdminCsp(options: CspOptions): string {
  return assemble(base(options), options);
}

/**
 * Responses that are not HTML documents (API routes, sitemap, robots, llms.txt, manifest,
 * security.txt, OG images): nothing may load and nothing may frame them. Static, set in
 * next.config.ts.
 */
export const NON_HTML_CSP = "default-src 'none'; frame-ancestors 'none'";

export const CSP_ENFORCE_HEADER = 'Content-Security-Policy';
export const CSP_REPORT_ONLY_HEADER = 'Content-Security-Policy-Report-Only';

/**
 * Header name: enforcing everywhere, unless the escape hatch `CSP_REPORT_ONLY=1` is set (lets the
 * team unblock a new pixel quickly while its hosts are added; see docs/HANDOFF.md).
 */
export function cspHeaderName(reportOnlyFlag: string | undefined): string {
  return reportOnlyFlag === '1' ? CSP_REPORT_ONLY_HEADER : CSP_ENFORCE_HEADER;
}
