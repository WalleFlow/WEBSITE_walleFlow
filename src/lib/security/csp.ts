import { activeIds, type IntegrationKey, type TrackingSettings } from '@/lib/tracking/config';

/*
 * Content-Security-Policy built from the active integrations (docs/06 · Cabeceras; plan phase 5).
 * Applied by src/proxy.ts, still as `Content-Security-Policy-Report-Only` (phase 9 enforces it).
 * Every integration contributes only the hosts it needs, and only while it is switched on with a
 * valid ID. With GTM active the other integrations are configured inside GTM, so their hosts are
 * still needed and still come from their own switches.
 */

type Directive = 'script-src' | 'img-src' | 'connect-src' | 'frame-src';
type HostTable = Partial<Record<Directive, readonly string[]>>;

/** Hosts per integration (vendor CSP guides; Report-Only surfaces anything missing). */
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
}

function originOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.origin : null;
  } catch {
    return null;
  }
}

function serialize(directives: Record<string, Set<string>>): string {
  return Object.entries(directives)
    .map(([name, values]) => (values.size > 0 ? `${name} ${[...values].join(' ')}` : name))
    .join('; ');
}

function base(options: CspOptions) {
  const supabase = originOf(options.supabaseUrl);
  // 'unsafe-inline' scripts: temporary while pages are static (D-010); phase 9 moves to hashes/nonce.
  const script = new Set(["'self'", "'unsafe-inline'", ...(options.dev ? ["'unsafe-eval'"] : [])]);
  const img = new Set(["'self'", 'data:', 'blob:', ...(supabase ? [supabase] : [])]);
  const connect = new Set(["'self'", ...(supabase ? [supabase] : [])]);
  const frame = new Set<string>();
  if (options.turnstile) {
    script.add(TURNSTILE_ORIGIN);
    frame.add(TURNSTILE_ORIGIN);
  }
  return { script, img, connect, frame };
}

function assemble(parts: ReturnType<typeof base>): string {
  return serialize({
    'default-src': new Set(["'self'"]),
    'script-src': parts.script,
    'style-src': new Set(["'self'", "'unsafe-inline'"]),
    'img-src': parts.img,
    'font-src': new Set(["'self'"]),
    'connect-src': parts.connect,
    'frame-src': parts.frame.size > 0 ? parts.frame : new Set(["'none'"]),
    'object-src': new Set(["'none'"]),
    'base-uri': new Set(["'self'"]),
    'form-action': new Set(["'self'"]),
    'frame-ancestors': new Set(["'none'"]),
    // `upgrade-insecure-requests` joins in phase 9: browsers ignore it in Report-Only and log an error.
  });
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
  return assemble(parts);
}

/** `/admin`: no third party at all except Supabase and Turnstile. */
export function buildAdminCsp(options: CspOptions): string {
  return assemble(base(options));
}

export const CSP_HEADER = 'Content-Security-Policy-Report-Only';
