import type { ConsentMode } from './config';

/*
 * Consent model (docs/05 · Consentimiento; plan phase 5). Pure functions shared by the client
 * islands, the proxy and /api/track. Cookie `walle_consent` (first party, 180 days, SameSite=Lax,
 * Secure over HTTPS): URI-encoded JSON `{ v, analytics, marketing, ts }`.
 */

export const CONSENT_COOKIE = 'walle_consent';
export const CONSENT_MAX_AGE = 180 * 24 * 60 * 60; // seconds
/** Session cookie with the visitor's country, written by the proxy only in US opt-out mode. */
export const GEO_COOKIE = 'walle_geo';

export interface ConsentChoice {
  analytics: boolean;
  marketing: boolean;
}

export interface StoredConsent extends ConsentChoice {
  /** Consent version (cookie policy version) the choice was made under. */
  v: string;
  /** Unix time (ms) of the choice. */
  ts: number;
}

export const DENIED: ConsentChoice = { analytics: false, marketing: false };

export function serializeConsent(choice: ConsentChoice, version: string, now = Date.now()): string {
  const value: StoredConsent = {
    v: version,
    analytics: choice.analytics,
    marketing: choice.marketing,
    ts: Math.floor(now),
  };
  return encodeURIComponent(JSON.stringify(value));
}

/** Parses the cookie value; `null` when absent, malformed or not exactly the expected shape. */
export function parseConsent(raw: string | undefined | null): StoredConsent | null {
  if (!raw || raw.length > 512) return null;
  let text = raw;
  try {
    text = decodeURIComponent(raw);
  } catch {
    return null;
  }
  try {
    const value: unknown = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (
      typeof record.v !== 'string' ||
      record.v.length === 0 ||
      record.v.length > 64 ||
      typeof record.analytics !== 'boolean' ||
      typeof record.marketing !== 'boolean' ||
      typeof record.ts !== 'number' ||
      !Number.isFinite(record.ts)
    ) {
      return null;
    }
    return { v: record.v, analytics: record.analytics, marketing: record.marketing, ts: record.ts };
  } catch {
    return null;
  }
}

/** The Global Privacy Control signal equals "no marketing": it can never be switched on. */
export function applyGpc(choice: ConsentChoice, gpc: boolean): ConsentChoice {
  return gpc ? { analytics: choice.analytics, marketing: false } : choice;
}

export interface ConsentContext {
  stored: StoredConsent | null;
  version: string;
  mode: ConsentMode;
  /** ISO country from the `walle_geo` cookie (US opt-out mode only). */
  country: string | null;
  gpc: boolean;
}

export interface ConsentResolution {
  /** What may load right now. */
  choice: ConsentChoice;
  /** `true` once a choice applies (stored, or the US opt-out default). Undecided = buffer events. */
  decided: boolean;
  /** The banner asks for (or confirms) a choice. */
  showBanner: boolean;
  source: 'stored' | 'us-opt-out-default' | 'opt-in-default';
}

/**
 * - A stored choice with the current version wins (GPC still forces marketing off).
 * - US opt-out mode and a US visitor: analytics and marketing load by default (marketing off with
 *   GPC); the banner stays visible so the visitor can reject or choose.
 * - Everyone else (and a version change): nothing loads until the visitor chooses (opt-in).
 */
export function resolveConsent(context: ConsentContext): ConsentResolution {
  const { stored, version, mode, country, gpc } = context;
  if (stored && stored.v === version) {
    return { choice: applyGpc(stored, gpc), decided: true, showBanner: false, source: 'stored' };
  }
  if (mode === 'us-opt-out' && country === 'US') {
    return {
      choice: applyGpc({ analytics: true, marketing: true }, gpc),
      decided: true,
      showBanner: true,
      source: 'us-opt-out-default',
    };
  }
  return { choice: DENIED, decided: false, showBanner: true, source: 'opt-in-default' };
}

/** Accept all (GPC keeps marketing off). */
export function acceptAll(gpc: boolean): ConsentChoice {
  return applyGpc({ analytics: true, marketing: true }, gpc);
}

/** Whether `category` may run under `choice`. */
export function allows(
  choice: ConsentChoice,
  category: 'analytics' | 'marketing' | 'any',
): boolean {
  if (category === 'any') return choice.analytics || choice.marketing;
  return choice[category];
}

/** Valid ISO 3166-1 alpha-2 country, or null (for `x-vercel-ip-country`). */
export function normalizeCountry(value: string | null | undefined): string | null {
  const code = value?.trim().toUpperCase();
  return code && /^[A-Z]{2}$/.test(code) ? code : null;
}

/**
 * Consent version: the current version of the Cookie Policy in both languages. Publishing a new
 * version of either one from the admin asks every visitor again.
 */
export function consentVersionFrom(enVersion: string, esVersion: string): string {
  return `${enVersion}/${esVersion}`.slice(0, 64);
}
