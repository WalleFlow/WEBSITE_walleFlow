import { createHmac, timingSafeEqual } from 'node:crypto';

/*
 * Browser binding for server-side conversions (SA-010). After a lead is stored, `submitLead`
 * sets a short-lived httpOnly cookie `event_id.hmac`; `/api/track` forwards the `Lead` event
 * only when the request carries that cookie for the same event_id. Knowing an event_id (it is
 * shared with the pixel platforms) is therefore not enough to trigger, or consume, the
 * conversion of someone else's lead.
 *
 * Key: IP_HASH_SALT (the server secret of the min-time token), with its own context prefix so
 * a lead token and an event proof can never be swapped for each other.
 */

export const LEAD_EVENT_COOKIE = 'walle_lead';
/** Same window as the lead lookup in /api/track (2 h). */
export const LEAD_EVENT_MAX_AGE_S = 2 * 60 * 60;

const CONTEXT = 'walle-lead-event:';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PROOF = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/;

function sign(secret: string, eventId: string): string {
  return createHmac('sha256', secret).update(`${CONTEXT}${eventId}`).digest('base64url');
}

/** `event_id.hmac`, or null when the event id is not a lowercase UUID. */
export function createLeadEventProof(secret: string, eventId: string): string | null {
  const id = eventId.toLowerCase();
  if (!UUID.test(id)) return null;
  return `${id}.${sign(secret, id)}`;
}

/** Constant-time check that `proof` was issued by this server for `eventId`. */
export function verifyLeadEventProof(
  proof: string | null | undefined,
  secret: string,
  eventId: string,
): boolean {
  if (!proof) return false;
  const match = PROOF.exec(proof);
  if (!match) return false;
  const [, id = '', mac = ''] = match;
  if (!UUID.test(id) || id !== eventId.toLowerCase()) return false;
  const expected = Buffer.from(sign(secret, id));
  const received = Buffer.from(mac);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
