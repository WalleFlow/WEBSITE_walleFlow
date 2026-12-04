import { z } from 'zod';

/*
 * Attribution attached to a lead (docs/05 · Atribución). The source is the first-party cookie
 * `walle_attr` written by phase 5; without it, the parameters of the current URL sent by the
 * form. Attribution never blocks a lead: values are trimmed, stripped of control characters
 * and cut to the column limits instead of being rejected.
 *
 * Cookie contract (`walle_attr`, URI-encoded JSON): either a flat object with the keys below,
 * or `{ "first": {...}, "last": {...} }`. The lead stores the LAST touch, completed with the
 * first touch for keys the last one lacks.
 */

/** Lead columns filled from attribution, with their max length (supabase/migrations). */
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

function clean(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(CONTROL_CHARS, '').trim().slice(0, max);
  return text === '' ? undefined : text;
}

/** Keeps only known keys with usable string values. */
export function pickAttribution(source: unknown): Attribution {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  const record = source as Record<string, unknown>;
  const result: Attribution = {};
  for (const key of attributionKeys) {
    const value = clean(record[key], attributionLimits[key]);
    if (value !== undefined) result[key] = value;
  }
  return result;
}

const MAX_COOKIE_LENGTH = 8192;

function parseJsonCookie(raw: string | undefined): unknown {
  if (!raw || raw.length > MAX_COOKIE_LENGTH) return undefined;
  try {
    let text = raw;
    try {
      text = decodeURIComponent(raw);
    } catch {
      // Not URI-encoded: parse as is.
    }
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Attribution from the `walle_attr` cookie, or `null` when the cookie is absent or unusable
 * (the caller then falls back to the URL parameters).
 */
export function attributionFromCookie(raw: string | undefined): Attribution | null {
  const parsed = parseJsonCookie(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const record = parsed as Record<string, unknown>;
  const touches = 'first' in record || 'last' in record;
  const result = touches
    ? { ...pickAttribution(record.first), ...pickAttribution(record.last) }
    : pickAttribution(record);
  return Object.keys(result).length > 0 ? result : null;
}

const consentValue = z.union([z.boolean(), z.string().max(100), z.number()]);
const consentStateSchema = z
  .record(z.string().max(64), z.union([consentValue, z.record(z.string().max(64), consentValue)]))
  .refine((value) => Object.keys(value).length <= 30);

export type ConsentState = z.infer<typeof consentStateSchema>;

/** The `walle_consent` cookie as stored JSON, or `null` when absent or invalid. */
export function consentFromCookie(raw: string | undefined): ConsentState | null {
  const parsed = consentStateSchema.safeParse(parseJsonCookie(raw));
  return parsed.success ? parsed.data : null;
}

/** Meta browser cookies (`_fbc`, `_fbp`) when present and well-formed. */
export function metaCookie(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  return /^fb\.\d\.\d{10,16}\.[A-Za-z0-9_.-]{1,400}$/.test(raw) ? raw : undefined;
}
