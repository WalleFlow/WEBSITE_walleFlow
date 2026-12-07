'use server';

import { after } from 'next/server';
import { cookies, headers } from 'next/headers';
import { getSettings } from '@/lib/content';
import { leadAutoReplyEmail, leadNotificationEmail } from '@/lib/email/templates';
import { sendEmail } from '@/lib/email/send';
import { getPathname } from '@/lib/i18n/navigation';
import { clientIpFrom } from '@/lib/security/client-ip';
import { leadRateLimitKeys, saltedHash } from '@/lib/security/hash';
import {
  createLeadEventProof,
  LEAD_EVENT_COOKIE,
  LEAD_EVENT_MAX_AGE_S,
} from '@/lib/security/lead-event-proof';
import { checkLeadToken, createLeadToken } from '@/lib/security/lead-token';
import {
  AUTO_REPLY_RATE_LIMIT,
  consumeRateLimit,
  LEAD_RATE_LIMITS,
} from '@/lib/security/rate-limit';
import { TURNSTILE_LEAD_ACTION, verifyTurnstile } from '@/lib/security/turnstile';
import { createAdminClient } from '@/lib/supabase/admin';
import { CONSENT_COOKIE, parseConsent } from '@/lib/tracking/consent';
import {
  fieldErrorKeys,
  leadEnvelopeSchema,
  leadFieldsSchema,
  type LeadFields,
  type SubmitLeadResult,
} from '@/lib/validation/lead';
import {
  attributionFromCookie,
  consentFromCookie,
  metaCookie,
  pickAttribution,
  type Attribution,
} from '@/lib/validation/lead-attribution';
import { insertLead, leadRecipients, supabaseRateLimitStore, type LeadInsert } from './lead-store';

/*
 * Lead pipeline (plan phase 4). Server defences, in this order:
 *   origin → zod → honeypot → minimum time → Turnstile (if configured) → rate limit → insert.
 * Honeypot filled or too fast: answered as success without storing (no hints for bots).
 * Errors outward are generic; logs carry reasons and codes, never personal data.
 *
 * Auto-reply (SA-005): the visitor-facing email goes to whatever address was typed, so it is
 * sent ONLY when Turnstile is configured and verified this submission, it contains no
 * visitor-supplied text, and a global cap (AUTO_REPLY_RATE_LIMIT) bounds it per hour. Without
 * Turnstile the lead is still stored and the internal notification still goes out (D-017).
 */

const VERIFICATION: SubmitLeadResult = { status: 'error', error: 'verification' };
const GENERIC: SubmitLeadResult = { status: 'error', error: 'generic' };
const SUCCESS: SubmitLeadResult = { status: 'success' };

function log(reason: string, extra: Record<string, string | number | boolean> = {}) {
  console.warn('[lead]', reason, extra);
}

function hashSalt(): string | null {
  const salt = process.env.IP_HASH_SALT?.trim();
  return salt && salt.length >= 16 ? salt : null;
}

function siteUrl(): URL | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '');
  } catch {
    return null;
  }
}

function requestHost(h: Headers): string | null {
  const host = (h.get('x-forwarded-host') ?? h.get('host'))?.split(',')[0]?.trim().toLowerCase();
  return host || null;
}

/** Explicit same-origin check (Next also checks Origin for Server Actions). */
function sameOrigin(h: Headers): boolean {
  const origin = h.get('origin');
  const host = requestHost(h);
  if (!origin || !host) return false;
  try {
    return new URL(origin).host.toLowerCase() === host;
  } catch {
    return false;
  }
}

/** First focus of the form: a signed timestamp for the minimum-time check. */
export async function beginLead(): Promise<{ token: string } | { token: null }> {
  const salt = hashSalt();
  if (!salt) {
    log('begin: IP_HASH_SALT is not configured');
    return { token: null };
  }
  if (!sameOrigin(await headers())) {
    log('begin: origin mismatch');
    return { token: null };
  }
  return { token: createLeadToken(salt) };
}

export async function submitLead(input: unknown): Promise<SubmitLeadResult> {
  try {
    return await processLead(input);
  } catch (error) {
    log('unexpected failure', { name: error instanceof Error ? error.name : 'unknown' });
    return GENERIC;
  }
}

async function processLead(input: unknown): Promise<SubmitLeadResult> {
  const h = await headers();

  // 1. Origin.
  if (!sameOrigin(h)) {
    log('origin mismatch');
    return VERIFICATION;
  }

  // 2. Shape (zod). Field errors go back as message keys; a broken envelope is not a user error.
  const raw = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const envelope = leadEnvelopeSchema.safeParse(raw);
  if (!envelope.success) {
    log('envelope invalid');
    return VERIFICATION;
  }
  const fields = leadFieldsSchema.safeParse(raw.fields);
  if (!fields.success) {
    return { status: 'invalid', fields: fieldErrorKeys(fields.error) };
  }
  const meta = envelope.data;
  const lead = fields.data;

  // 3. Honeypot.
  if (meta.website.trim() !== '') {
    log('honeypot filled');
    return SUCCESS;
  }

  // 4. Minimum time (signed token).
  const salt = hashSalt();
  if (!salt) {
    log('IP_HASH_SALT is not configured');
    return GENERIC;
  }
  const tokenCheck = checkLeadToken(meta.token, salt);
  if (tokenCheck === 'too_fast') {
    log('submitted too fast');
    return SUCCESS;
  }
  if (tokenCheck !== 'ok') {
    log('token rejected', { check: tokenCheck });
    return VERIFICATION;
  }

  const ip = clientIpFrom(h);

  // 5. Turnstile, only when both keys are configured (D-017).
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  let turnstileVerified = false;
  if (turnstileSecret && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
    const allowedHostnames = [siteUrl()?.hostname, requestHost(h)?.split(':')[0]]
      .filter((host): host is string => Boolean(host))
      .map((host) => host.toLowerCase());
    const turnstile = await verifyTurnstile({
      secret: turnstileSecret,
      token: meta.turnstileToken,
      remoteIp: ip,
      expectedAction: TURNSTILE_LEAD_ACTION,
      allowedHostnames,
      idempotencyKey: meta.eventId,
    });
    if (!turnstile.ok) {
      log('turnstile failed', { reason: turnstile.reason, codes: turnstile.codes?.join(',') ?? '' });
      return VERIFICATION;
    }
    turnstileVerified = true;
  }

  const db = createAdminClient();
  if (!db) {
    log('Supabase server credentials are not configured');
    return GENERIC;
  }

  // 6. Rate limit: 5/h per IP, 3/day per email (hashed keys).
  const keys = leadRateLimitKeys(salt, ip ?? 'unknown', lead.email);
  const decision = await consumeRateLimit(supabaseRateLimitStore(db), [
    { key: keys.ip, ...LEAD_RATE_LIMITS.ip },
    { key: keys.email, ...LEAD_RATE_LIMITS.email },
  ]);
  if (!decision.allowed) {
    log('rate limited', { rule: decision.rule === 0 ? 'ip' : 'email' });
    return { status: 'error', error: 'rateLimited' };
  }
  if (decision.degraded) log('rate limit store unavailable, failing open');

  // 7. Insert.
  const jar = await cookies();
  const attribution: Attribution = attributionFromCookie(jar.get('walle_attr')?.value) ?? {
    ...pickAttribution(meta.attribution),
    ...pickAttribution({ referrer: meta.referrer }),
  };
  attribution.fbc ??= metaCookie(jar.get('_fbc')?.value);
  attribution.fbp ??= metaCookie(jar.get('_fbp')?.value);

  const row: LeadInsert = {
    name: lead.name,
    email: lead.email,
    phone: lead.phone ?? null,
    company: lead.company,
    business_type: lead.businessType,
    // Only "other" carries a detail (column from migration 20261207191740).
    ...(lead.businessTypeOther ? { business_type_detail: lead.businessTypeOther } : {}),
    monthly_volume: lead.monthlyVolume,
    message: lead.message ?? null,
    locale: meta.locale,
    source_path: meta.sourcePath ?? null,
    landing_slug: meta.landingSlug ?? null,
    ...attribution,
    consent_privacy: lead.consentPrivacy,
    consent_marketing: lead.consentMarketing,
    consent_state: consentFromCookie(jar.get('walle_consent')?.value),
    ip_hash: ip ? saltedHash(salt, ip) : null,
    user_agent: h.get('user-agent')?.slice(0, 300) ?? null,
    event_id: meta.eventId,
  };

  const inserted = await insertLead(db, row);
  if (inserted.status === 'duplicate') {
    log('duplicate event id');
    return SUCCESS;
  }
  if (inserted.status === 'failed') {
    log('insert failed', { code: inserted.code });
    return GENERIC;
  }

  // Browser binding for the server-side conversion (SA-010): only with marketing consent and
  // no GPC signal, since its sole use is forwarding the conversion to ad platforms.
  const consent = parseConsent(jar.get(CONSENT_COOKIE)?.value);
  const proof = createLeadEventProof(salt, meta.eventId);
  if (proof && consent?.marketing && h.get('sec-gpc') !== '1') {
    jar.set(LEAD_EVENT_COOKIE, proof, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: LEAD_EVENT_MAX_AGE_S,
    });
  }

  // Emails after the response: a failure never breaks the submission.
  const leadId = inserted.id;
  after(() =>
    sendLeadEmails(leadId, lead, meta.locale, meta.sourcePath, meta.landingSlug, attribution, {
      autoReply: turnstileVerified,
    }),
  );
  return SUCCESS;
}

/**
 * Whether the auto-reply may go out now: Turnstile verified for this submission, and the global
 * hourly cap not reached. The cap fails CLOSED (unlike the lead limit): skipping a courtesy
 * email is harmless, relaying mail is not.
 */
async function autoReplyAllowed(turnstileVerified: boolean): Promise<boolean> {
  if (!turnstileVerified) {
    log('auto-reply skipped: Turnstile not configured or not verified');
    return false;
  }
  const db = createAdminClient();
  if (!db) return false;
  const decision = await consumeRateLimit(supabaseRateLimitStore(db), [{ ...AUTO_REPLY_RATE_LIMIT }]);
  if (!decision.allowed) {
    log('auto-reply skipped: global hourly cap reached', { limit: AUTO_REPLY_RATE_LIMIT.limit });
    return false;
  }
  if (decision.degraded) {
    log('auto-reply skipped: cap store unavailable');
    return false;
  }
  return true;
}

async function sendLeadEmails(
  id: string,
  lead: LeadFields,
  locale: 'en' | 'es',
  sourcePath: string | undefined,
  landingSlug: string | undefined,
  attribution: Attribution,
  options: { autoReply: boolean },
): Promise<void> {
  try {
    const db = createAdminClient();
    const [settings, recipients, sendAutoReply] = await Promise.all([
      getSettings(),
      db ? leadRecipients(db) : Promise.resolve([]),
      autoReplyAllowed(options.autoReply),
    ]);
    const base = siteUrl()?.origin ?? '';

    const notification = leadNotificationEmail({
      id,
      ...lead,
      locale,
      sourcePath,
      landingSlug,
      attribution,
      adminUrl: `${base}/admin/leads/${id}`,
      legalName: settings.legalName,
    });

    await Promise.all([
      sendEmail({
        kind: 'lead_notification',
        to: recipients,
        content: notification,
        replyTo: lead.email,
        idempotencyKey: `lead-notification/${id}`,
      }),
      sendAutoReply
        ? sendEmail({
            kind: 'lead_auto_reply',
            to: [lead.email],
            content: leadAutoReplyEmail({
              locale,
              legalName: settings.legalName,
              privacyUrl: `${base}${getPathname({ href: '/legal/privacy', locale })}`,
            }),
            replyTo: settings.emails.general,
            idempotencyKey: `lead-auto-reply/${id}`,
          })
        : Promise.resolve(),
    ]);
  } catch {
    console.error('[lead] emails failed', { leadId: id });
  }
}
