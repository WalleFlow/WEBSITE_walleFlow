import { supabaseRateLimitStore } from '@/app/actions/lead-store';
import { getLegalDocument, getSettings } from '@/lib/content';
import { rateLimitIdentity } from '@/lib/security/client-ip';
import { saltedHash } from '@/lib/security/hash';
import { verifyLeadEventProof } from '@/lib/security/lead-event-proof';
import { consumeRateLimit, type RateLimitDecision } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { consentVersionFrom } from '@/lib/tracking/consent';
import { handleTrack, type TrackLead } from '@/lib/tracking/track-handler';

export const dynamic = 'force-dynamic';

/** 30 forwarded conversions per hour per IP; each event_id is forwarded once (24 h window). */
const IP_RULE = { limit: 30, windowMs: 60 * 60 * 1000 };
const EVENT_RULE = { limit: 1, windowMs: 24 * 60 * 60 * 1000 };

function salt(): string | null {
  const value = process.env.IP_HASH_SALT?.trim();
  return value && value.length >= 16 ? value : null;
}

async function rateLimit(ip: string, eventId: string): Promise<RateLimitDecision> {
  const db = createAdminClient();
  const hashSalt = salt();
  // Without storage or salt the limiter cannot run: fail open like the lead form (D-041).
  if (!db || !hashSalt) return { allowed: true, degraded: true };
  return consumeRateLimit(supabaseRateLimitStore(db), [
    { key: `track:ip:${saltedHash(hashSalt, rateLimitIdentity(ip))}`, ...IP_RULE },
    { key: `track:event:${saltedHash(hashSalt, eventId)}`, ...EVENT_RULE },
  ]);
}

function verifyLeadProof(proof: string | undefined, eventId: string): boolean {
  const hashSalt = salt();
  // Without the secret no proof can be issued or checked: nothing is forwarded (fail closed).
  return hashSalt ? verifyLeadEventProof(proof, hashSalt, eventId) : false;
}

async function findLead(eventId: string): Promise<TrackLead | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .from('leads')
    .select('email, phone, fbc, fbp, ttclid, source_path, created_at')
    .eq('event_id', eventId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    email: data.email,
    phone: data.phone,
    fbc: data.fbc,
    fbp: data.fbp,
    ttclid: data.ttclid,
    sourcePath: data.source_path,
    createdAt: data.created_at,
  };
}

async function consentVersion(): Promise<string> {
  const [en, es] = await Promise.all([
    getLegalDocument('cookies', 'en'),
    getLegalDocument('cookies', 'es'),
  ]);
  return consentVersionFrom(en.version, es.version);
}

export async function POST(request: Request): Promise<Response> {
  return handleTrack(request, {
    tracking: async () => (await getSettings()).tracking,
    consentVersion,
    rateLimit,
    verifyLeadProof,
    findLead,
    env: {
      metaToken: process.env.META_CAPI_ACCESS_TOKEN?.trim() || undefined,
      tiktokToken: process.env.TIKTOK_EVENTS_ACCESS_TOKEN?.trim() || undefined,
      metaTestCode: process.env.META_CAPI_TEST_EVENT_CODE?.trim() || undefined,
      tiktokTestCode: process.env.TIKTOK_EVENTS_TEST_EVENT_CODE?.trim() || undefined,
    },
  });
}

function methodNotAllowed(): Response {
  return Response.json(
    { ok: false, error: 'method_not_allowed' },
    { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } },
  );
}

export const GET = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
export const HEAD = methodNotAllowed;
export const OPTIONS = methodNotAllowed;
