import type { SiteSettingsData } from '@/content/schema/settings';

/*
 * Public measurement configuration (docs/05 · Integraciones). Built from `site_settings.tracking`
 * on the server and handed to the client islands as a prop. Contains public IDs only: the
 * server tokens (Meta CAPI, TikTok Events API) never appear here.
 */

export type TrackingSettings = SiteSettingsData['tracking'];
export type ConsentMode = TrackingSettings['consentMode'];
export type ConsentCategory = 'analytics' | 'marketing';

export const integrationKeys = [
  'gtm',
  'ga4',
  'googleAds',
  'metaPixel',
  'tiktok',
  'linkedin',
  'clarity',
] as const;
export type IntegrationKey = (typeof integrationKeys)[number];

/** Consent category each integration needs before it may load (GTM: either category). */
export const integrationCategory: Record<IntegrationKey, ConsentCategory | 'any'> = {
  gtm: 'any',
  ga4: 'analytics',
  googleAds: 'marketing',
  metaPixel: 'marketing',
  tiktok: 'marketing',
  linkedin: 'marketing',
  clarity: 'analytics',
};

/**
 * Expected ID formats. An enabled integration whose ID does not match is treated as inactive:
 * nothing is injected with a malformed ID (the schema already restricts the charset).
 */
const idFormats: Record<IntegrationKey, RegExp> = {
  gtm: /^GTM-[A-Z0-9]{4,12}$/,
  ga4: /^G-[A-Z0-9]{4,16}$/,
  googleAds: /^AW-\d{6,14}$/,
  metaPixel: /^\d{8,20}$/,
  tiktok: /^[A-Z0-9]{8,32}$/,
  linkedin: /^\d{3,12}$/,
  clarity: /^[a-z0-9]{6,16}$/,
};

/** Normalises an admin-entered ID (`AW-` is optional for Google Ads, case for the Google IDs). */
export function normalizeId(key: IntegrationKey, raw: string): string | null {
  let id = raw.trim();
  if (key === 'gtm' || key === 'ga4') id = id.toUpperCase();
  if (key === 'googleAds') id = /^\d+$/.test(id) ? `AW-${id}` : id.toUpperCase();
  if (key === 'tiktok') id = id.toUpperCase();
  if (key === 'clarity') id = id.toLowerCase();
  return idFormats[key].test(id) ? id : null;
}

/** IDs of the integrations that are switched on AND have a valid ID. */
export type ActiveIds = Partial<Record<IntegrationKey, string>>;

export interface TrackingConfig {
  ids: ActiveIds;
  /** Google Ads conversion label for `generate_lead` (empty = no Ads conversion event). */
  adsConversionLabel: string;
  /** Test mode: events are printed to the console and not sent. */
  debug: boolean;
  consentMode: ConsentMode;
  /** Shows "Your privacy choices" in the footer. */
  privacyChoicesLink: boolean;
  /** Version of the consent (cookie policy). A different stored version asks again. */
  consentVersion: string;
}

export function activeIds(tracking: TrackingSettings): ActiveIds {
  const ids: ActiveIds = {};
  for (const key of integrationKeys) {
    const entry = tracking[key];
    if (!entry.enabled) continue;
    const id = normalizeId(key, entry.id);
    if (id) ids[key] = id;
  }
  return ids;
}

export function toTrackingConfig(
  tracking: TrackingSettings,
  consentVersion: string,
): TrackingConfig {
  const ids = activeIds(tracking);
  const label = tracking.googleAds.conversionLabel.trim();
  return {
    ids,
    adsConversionLabel: ids.googleAds && /^[A-Za-z0-9_-]{1,64}$/.test(label) ? label : '',
    debug: tracking.testMode,
    consentMode: tracking.consentMode,
    privacyChoicesLink: tracking.usPrivacyChoices || tracking.consentMode === 'us-opt-out',
    consentVersion,
  };
}

/**
 * GTM rule (docs/05): with GTM active, events go to `dataLayer` and every other tag is
 * configured inside GTM, so direct pixels are not injected (no duplicated events).
 */
export function directIntegrations(ids: ActiveIds): ActiveIds {
  if (ids.gtm) return { gtm: ids.gtm };
  return ids;
}

/** Name of the e2e-only override cookie (see ./test-override.ts). */
export const TEST_OVERRIDE_COOKIE = 'walle_test_tracking';

/**
 * Whether this build honours the e2e override: only with NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1
 * (set by the Playwright web server) and never on a Vercel production deployment. Literal
 * accesses so Next inlines the public values in client bundles.
 */
export function testOverridesAllowed(): boolean {
  return (
    process.env.NEXT_PUBLIC_WALLE_TEST_OVERRIDES === '1' &&
    process.env.VERCEL_ENV !== 'production' &&
    process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production'
  );
}

export function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(';')) {
    const item = part.trim();
    if (item.startsWith(prefix)) return item.slice(prefix.length);
  }
  return undefined;
}
