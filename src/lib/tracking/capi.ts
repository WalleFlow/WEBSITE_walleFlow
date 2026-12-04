import 'server-only';
import { createHash } from 'node:crypto';

/*
 * Server-side conversions (docs/05): Meta Conversions API and TikTok Events API for `Lead`.
 * Minimal payloads: event name, time, event_id (dedup with the browser pixel), source URL, IP,
 * user agent, click cookies and — ONLY with marketing consent — the normalised, SHA-256 hashed
 * email and phone. Tokens come from server env vars and are never logged.
 */

export const META_GRAPH_VERSION = 'v26.0';
export const META_ENDPOINT = (pixelId: string) =>
  `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(pixelId)}/events`;
export const TIKTOK_ENDPOINT = 'https://business-api.tiktok.com/open_api/v1.3/event/track/';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** E.164 digits without "+" (Meta `ph`). */
export function phoneDigits(e164: string): string {
  return e164.replace(/\D/g, '');
}

/** E.164 with "+" (TikTok, Google enhanced conversions). */
export function phoneE164(e164: string): string {
  const digits = phoneDigits(e164);
  return digits ? `+${digits}` : '';
}

export interface ServerLeadEvent {
  eventId: string;
  /** Unix seconds. */
  eventTime: number;
  sourceUrl: string;
  ip: string | null;
  userAgent: string | null;
  fbc?: string | null;
  fbp?: string | null;
  ttclid?: string | null;
  ttp?: string | null;
  /** Present only when marketing consent was given. */
  email?: string | null;
  phone?: string | null;
}

export function buildMetaPayload(event: ServerLeadEvent, testEventCode?: string | null) {
  const userData: Record<string, unknown> = {};
  if (event.ip) userData.client_ip_address = event.ip;
  if (event.userAgent) userData.client_user_agent = event.userAgent;
  if (event.fbc) userData.fbc = event.fbc;
  if (event.fbp) userData.fbp = event.fbp;
  if (event.email) userData.em = [sha256(normalizeEmail(event.email))];
  if (event.phone && phoneDigits(event.phone)) userData.ph = [sha256(phoneDigits(event.phone))];
  return {
    data: [
      {
        event_name: 'Lead',
        event_time: event.eventTime,
        event_id: event.eventId,
        action_source: 'website',
        event_source_url: event.sourceUrl,
        user_data: userData,
      },
    ],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };
}

export function buildTikTokPayload(
  event: ServerLeadEvent,
  pixelCode: string,
  testEventCode?: string | null,
) {
  const user: Record<string, unknown> = {};
  if (event.email) user.email = sha256(normalizeEmail(event.email));
  if (event.phone && phoneDigits(event.phone)) user.phone = sha256(phoneE164(event.phone));
  if (event.ttclid) user.ttclid = event.ttclid;
  if (event.ttp) user.ttp = event.ttp;
  if (event.ip) user.ip = event.ip;
  if (event.userAgent) user.user_agent = event.userAgent;
  return {
    event_source: 'web',
    event_source_id: pixelCode,
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
    data: [
      {
        event: 'SubmitForm',
        event_time: event.eventTime,
        event_id: event.eventId,
        user,
        page: { url: event.sourceUrl },
      },
    ],
  };
}

/** Hashed user data for Google's enhanced conversions (`gtag('set','user_data')`). */
export function googleUserData(email: string | null | undefined, phone: string | null | undefined) {
  const data: Record<string, string> = {};
  if (email) data.sha256_email_address = sha256(normalizeEmail(email));
  if (phone && phoneDigits(phone)) data.sha256_phone_number = sha256(phoneE164(phone));
  return data;
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface SendResult {
  destination: 'meta' | 'tiktok';
  ok: boolean;
  status: number | null;
}

const TIMEOUT_MS = 4_000;

export async function sendMeta(
  pixelId: string,
  token: string,
  payload: ReturnType<typeof buildMetaPayload>,
  fetchImpl: FetchLike = fetch,
): Promise<SendResult> {
  try {
    const response = await fetchImpl(META_ENDPOINT(pixelId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Token in the body, not the URL, so it never ends up in request logs.
      body: JSON.stringify({ ...payload, access_token: token }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return { destination: 'meta', ok: response.ok, status: response.status };
  } catch {
    return { destination: 'meta', ok: false, status: null };
  }
}

export async function sendTikTok(
  token: string,
  payload: ReturnType<typeof buildTikTokPayload>,
  fetchImpl: FetchLike = fetch,
): Promise<SendResult> {
  try {
    const response = await fetchImpl(TIKTOK_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Access-Token': token },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // TikTok answers 200 with a non-zero `code` on logical errors.
    let ok = response.ok;
    if (ok) {
      const body = (await response.json().catch(() => null)) as { code?: number } | null;
      ok = body?.code === 0;
    }
    return { destination: 'tiktok', ok, status: response.status };
  } catch {
    return { destination: 'tiktok', ok: false, status: null };
  }
}
