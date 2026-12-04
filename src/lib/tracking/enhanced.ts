/*
 * Enhanced conversions for Google (SA-010): the hashed email/phone are computed IN THE BROWSER
 * from the values the visitor has just typed, never returned by the server. The contact form
 * hands them over right after a successful submission; `track.ts` takes them (once) for the
 * matching `generate_lead` and hashes them only when marketing consent is granted. Nothing is
 * stored: the values live in memory, for one event, for at most 10 minutes.
 */

interface PendingIdentifiers {
  email: string;
  phone: string | null;
  at: number;
}

const TTL_MS = 10 * 60 * 1000;
const pending = new Map<string, PendingIdentifiers>();

/** Called by the contact form after a successful submission (normalized values). */
export function rememberLeadIdentifiers(
  eventId: string,
  identifiers: { email: string; phone?: string | null },
): void {
  const now = Date.now();
  for (const [key, value] of pending) if (now - value.at > TTL_MS) pending.delete(key);
  pending.set(eventId, { email: identifiers.email, phone: identifiers.phone ?? null, at: now });
}

/** Removes and returns the identifiers of an event (single use). */
export function takeLeadIdentifiers(eventId: string): PendingIdentifiers | null {
  const value = pending.get(eventId) ?? null;
  pending.delete(eventId);
  if (!value || Date.now() - value.at > TTL_MS) return null;
  return value;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Google's `user_data` for enhanced conversions: SHA-256 of the trimmed, lowercased email and
 * of the E.164 phone (with "+"). Empty object when nothing usable is present or hashing fails.
 */
export async function hashedUserData(
  identifiers: { email: string; phone: string | null } | null,
): Promise<Record<string, string>> {
  const data: Record<string, string> = {};
  if (!identifiers || typeof crypto === 'undefined' || !crypto.subtle) return data;
  try {
    const email = identifiers.email.trim().toLowerCase();
    if (email) data.sha256_email_address = await sha256Hex(email);
    const digits = (identifiers.phone ?? '').replace(/\D/g, '');
    if (digits) data.sha256_phone_number = await sha256Hex(`+${digits}`);
  } catch {
    return {};
  }
  return data;
}
