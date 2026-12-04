import { createHmac, timingSafeEqual } from 'node:crypto';

/*
 * Minimum fill time (docs/06, plan phase 4). `beginLead()` issues `ts.hmac` on the first focus
 * of the form; `submitLead()` requires the token to be authentic and older than 2 s but younger
 * than 2 h. The HMAC key is IP_HASH_SALT (server-only), so the client cannot forge a timestamp.
 */

export const LEAD_TOKEN_MIN_AGE_MS = 2_000;
export const LEAD_TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1_000;

export type LeadTokenCheck = 'ok' | 'too_fast' | 'expired' | 'invalid';

const TOKEN = /^(\d{13})\.([A-Za-z0-9_-]{43})$/;

function sign(secret: string, timestamp: string): string {
  return createHmac('sha256', secret).update(`walle-lead:${timestamp}`).digest('base64url');
}

export function createLeadToken(secret: string, now: number = Date.now()): string {
  const timestamp = String(Math.trunc(now)).padStart(13, '0');
  return `${timestamp}.${sign(secret, timestamp)}`;
}

export function checkLeadToken(
  token: string,
  secret: string,
  now: number = Date.now(),
): LeadTokenCheck {
  const match = TOKEN.exec(token);
  if (!match) return 'invalid';
  const [, timestamp = '', mac = ''] = match;
  const expected = Buffer.from(sign(secret, timestamp));
  const received = Buffer.from(mac);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return 'invalid';
  }
  const age = now - Number(timestamp);
  // A timestamp from the future (beyond small clock skew) was never issued by this server.
  if (age < -5_000) return 'invalid';
  if (age <= LEAD_TOKEN_MIN_AGE_MS) return 'too_fast';
  if (age >= LEAD_TOKEN_MAX_AGE_MS) return 'expired';
  return 'ok';
}
