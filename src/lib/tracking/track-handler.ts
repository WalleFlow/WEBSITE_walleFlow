import 'server-only';
import { z } from 'zod';
import type { RateLimitDecision } from '@/lib/security/rate-limit';
import { LEAD_EVENT_COOKIE } from '@/lib/security/lead-event-proof';
import {
  buildMetaPayload,
  buildTikTokPayload,
  sendMeta,
  sendTikTok,
  type SendResult,
} from './capi';
import { activeIds, type TrackingSettings } from './config';
import { CONSENT_COOKIE, parseConsent } from './consent';

/*
 * POST /api/track (docs/05, docs/06): server-side `Lead` for Meta CAPI and TikTok Events API.
 * The browser sends only { event, event_id, event_source_url }; the lead itself (and its email
 * and phone) is looked up on the server by its event_id, which also proves the conversion is
 * real (a lead stored in the last 2 hours). Defences in order: size → origin → zod → consent
 * (marketing, current version, no GPC) → browser binding (the httpOnly `walle_lead` cookie set
 * by `submitLead` for this event_id, SA-010) → rate limit (per IP and once per event) → lead
 * lookup. The response never contains anything derived from the lead (no hashed email/phone):
 * enhanced conversions are computed in the browser from what the visitor just typed.
 * Failures towards Meta/TikTok are logged without personal data and never affect the visitor.
 */

export const trackBodySchema = z
  .object({
    event: z.literal('generate_lead'),
    event_id: z.uuid(),
    event_source_url: z.url({ protocol: /^https?$/ }).max(2000),
  })
  .strict();

export const MAX_BODY_BYTES = 2048;
export const LEAD_MAX_AGE_MS = 2 * 60 * 60 * 1000;

export interface TrackLead {
  email: string;
  phone: string | null;
  fbc: string | null;
  fbp: string | null;
  ttclid: string | null;
  sourcePath: string | null;
  createdAt: string;
}

export interface TrackDeps {
  tracking: () => Promise<TrackingSettings>;
  consentVersion: () => Promise<string>;
  /** Hit the limiter for this IP and event; storage errors fail open (see rate-limit.ts). */
  rateLimit: (ip: string, eventId: string) => Promise<RateLimitDecision>;
  /** True when `proof` (the `walle_lead` cookie) was issued by this server for `eventId`. */
  verifyLeadProof: (proof: string | undefined, eventId: string) => boolean;
  findLead: (eventId: string) => Promise<TrackLead | null>;
  env: { metaToken?: string; tiktokToken?: string; metaTestCode?: string; tiktokTestCode?: string };
  fetchImpl?: (input: string, init: RequestInit) => Promise<Response>;
  now?: () => number;
  log?: (message: string, context: Record<string, string | number | boolean | null>) => void;
}

const noStore = { 'Cache-Control': 'no-store' };

function json(body: Record<string, unknown>, status: number, extra: HeadersInit = {}): Response {
  const headers = new Headers(noStore);
  new Headers(extra).forEach((value, key) => headers.append(key, value));
  return Response.json(body, { status, headers });
}

/** Expires the binding cookie once the conversion was handled (single use per browser). */
const CLEAR_PROOF = { 'Set-Cookie': `${LEAD_EVENT_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` };

function cookieValue(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return undefined;
}

function requestHost(headers: Headers): string | null {
  const host = (headers.get('x-forwarded-host') ?? headers.get('host'))
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  return host || null;
}

function sameOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  const host = requestHost(headers);
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function clientIp(headers: Headers): string | null {
  for (const candidate of [
    headers.get('x-real-ip'),
    headers.get('x-forwarded-for')?.split(',')[0],
  ]) {
    const value = candidate?.trim();
    if (value && value.length <= 64 && /^[0-9A-Fa-f:.]+$/.test(value)) return value;
  }
  return null;
}

const META_COOKIE = /^fb\.\d\.\d{10,16}\.[A-Za-z0-9_.-]{1,400}$/;

export async function handleTrack(request: Request, deps: TrackDeps): Promise<Response> {
  const log = deps.log ?? ((message, context) => console.warn('[track]', message, context));
  const now = deps.now?.() ?? Date.now();
  const headers = request.headers;

  const declared = Number(headers.get('content-length') ?? '0');
  if (declared > MAX_BODY_BYTES) return json({ ok: false, error: 'too_large' }, 413);
  if (!sameOrigin(headers)) return json({ ok: false, error: 'forbidden' }, 403);
  if (!(headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) {
    return json({ ok: false, error: 'unsupported_media_type' }, 415);
  }

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return json({ ok: false, error: 'too_large' }, 413);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ ok: false, error: 'invalid' }, 400);
  }
  const parsed = trackBodySchema.safeParse(raw);
  if (!parsed.success) return json({ ok: false, error: 'invalid' }, 400);
  const body = parsed.data;

  // Marketing consent, under the current consent version, and no GPC signal.
  const cookieHeader = headers.get('cookie');
  const consent = parseConsent(cookieValue(cookieHeader, CONSENT_COOKIE));
  const gpc = headers.get('sec-gpc') === '1';
  if (!consent || !consent.marketing || gpc || consent.v !== (await deps.consentVersion())) {
    return json({ ok: true, forwarded: 0 }, 202);
  }

  // Only the browser that submitted the lead may forward (and so consume) its conversion.
  if (!deps.verifyLeadProof(cookieValue(cookieHeader, LEAD_EVENT_COOKIE), body.event_id)) {
    return json({ ok: true, forwarded: 0 }, 202);
  }

  const ip = clientIp(headers);
  const limit = await deps.rateLimit(ip ?? 'unknown', body.event_id);
  if (!limit.allowed) {
    // Rule 0 = per IP; rule 1 = this event was already forwarded.
    return limit.rule === 0
      ? json({ ok: false, error: 'rate_limited' }, 429)
      : json({ ok: true, forwarded: 0 }, 200);
  }
  if (limit.degraded) log('rate limit degraded', { reason: 'storage' });

  const lead = await deps.findLead(body.event_id);
  if (!lead || now - Date.parse(lead.createdAt) > LEAD_MAX_AGE_MS) {
    return json({ ok: true, forwarded: 0 }, 202);
  }

  const tracking = await deps.tracking();
  const ids = activeIds(tracking);
  // The source URL must be this site; otherwise fall back to the lead's own page.
  let sourceUrl = body.event_source_url;
  try {
    if (new URL(sourceUrl).host.toLowerCase() !== requestHost(headers)) throw new Error('foreign');
  } catch {
    const origin = headers.get('origin') ?? '';
    sourceUrl = `${origin}${lead.sourcePath ?? '/'}`;
  }

  const fbc = lead.fbc ?? cookieValue(cookieHeader, '_fbc');
  const fbp = lead.fbp ?? cookieValue(cookieHeader, '_fbp');
  const ttp = cookieValue(cookieHeader, '_ttp');
  const event = {
    eventId: body.event_id,
    eventTime: Math.floor(now / 1000),
    sourceUrl,
    ip,
    userAgent: headers.get('user-agent')?.slice(0, 500) ?? null,
    fbc: fbc && META_COOKIE.test(fbc) ? fbc : null,
    fbp: fbp && META_COOKIE.test(fbp) ? fbp : null,
    ttclid: lead.ttclid,
    ttp: ttp && /^[A-Za-z0-9_.-]{1,200}$/.test(ttp) ? ttp : null,
    // Marketing consent is established above: hashed contact data may be sent.
    email: lead.email,
    phone: lead.phone,
  };

  const sends: Promise<SendResult>[] = [];
  if (ids.metaPixel && deps.env.metaToken) {
    sends.push(
      sendMeta(
        ids.metaPixel,
        deps.env.metaToken,
        buildMetaPayload(event, deps.env.metaTestCode),
        deps.fetchImpl,
      ),
    );
  }
  if (ids.tiktok && deps.env.tiktokToken) {
    sends.push(
      sendTikTok(
        deps.env.tiktokToken,
        buildTikTokPayload(event, ids.tiktok, deps.env.tiktokTestCode),
        deps.fetchImpl,
      ),
    );
  }
  const results = await Promise.all(sends);
  for (const result of results) {
    if (!result.ok)
      log('server event failed', { destination: result.destination, status: result.status });
  }

  return json(
    { ok: true, forwarded: results.filter((result) => result.ok).length },
    200,
    CLEAR_PROOF,
  );
}
