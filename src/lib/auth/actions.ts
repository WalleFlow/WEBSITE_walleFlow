'use server';

import { headers } from 'next/headers';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  loginSchema,
  newPasswordSchema,
  recoverySchema,
  safeAdminNext,
  totpCodeSchema,
} from './password';
import { StaffAuthError } from './roles';
import { requireStaff, resolveStaff, type StaffLookupClient } from './staff';

/*
 * Authentication steps of the admin. These are the only Server Actions that do not
 * require an `aal2` session — by definition they run before it exists:
 * - signIn / requestPasswordRecovery / completeEmailLink: no session yet;
 * - setPassword / MFA enrol and verify: `requireStaff({ aal: 'aal1' })` (an active
 *   staff profile with a password session);
 * - signOut: ends whatever session the cookies carry.
 * Error messages are generic (no account enumeration).
 */

export type AuthResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: AuthErrorCode };

export type AuthErrorCode =
  | 'invalid'
  | 'invalid_credentials'
  | 'captcha'
  | 'rate_limited'
  | 'inactive'
  | 'forbidden'
  | 'unauthenticated'
  | 'mfa_required'
  | 'mfa_invalid'
  | 'weak_password'
  | 'same_password'
  | 'link_invalid'
  | 'not_configured'
  | 'generic';

function authErrorFromCode(code: string | undefined): AuthErrorCode {
  switch (code) {
    case 'captcha_failed':
      return 'captcha';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rate_limited';
    case 'weak_password':
      return 'weak_password';
    case 'same_password':
      return 'same_password';
    case 'mfa_verification_failed':
    case 'mfa_challenge_expired':
      return 'mfa_invalid';
    case 'insufficient_aal':
      return 'mfa_required';
    default:
      return 'generic';
  }
}

function staffErrorCode(error: unknown): AuthErrorCode {
  if (error instanceof StaffAuthError) {
    return error.code === 'not_configured' ? 'not_configured' : error.code;
  }
  return 'generic';
}

async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV === 'production' && configured) return configured.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/** Email + password. On success the user always goes through /admin/mfa (enrol or challenge). */
export async function signIn(input: unknown): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'invalid' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'not_configured' };

  const { email, password, captchaToken, next } = parsed.data;
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: captchaToken ? { captchaToken } : undefined,
  });
  if (error) {
    const mapped = authErrorFromCode(error.code);
    return { ok: false, error: mapped === 'generic' ? 'invalid_credentials' : mapped };
  }

  try {
    await resolveStaff(supabase as unknown as StaffLookupClient, { aal: 'aal1' });
  } catch (staffError) {
    // Not staff or deactivated: end the session at once.
    await supabase.auth.signOut({ scope: 'local' });
    const code = staffErrorCode(staffError);
    return { ok: false, error: code === 'inactive' ? 'inactive' : 'invalid_credentials' };
  }

  const target = safeAdminNext(next);
  const query = target === '/admin' ? '' : `?next=${encodeURIComponent(target)}`;
  return { ok: true, redirectTo: `/admin/mfa${query}` };
}

/** Sends the recovery email. Always answers OK unless the input or captcha is invalid. */
export async function requestPasswordRecovery(input: unknown): Promise<AuthResult> {
  const parsed = recoverySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'invalid' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'not_configured' };

  const origin = await siteOrigin();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/admin/auth/callback`,
    captchaToken: parsed.data.captchaToken,
  });
  if (error) {
    const mapped = authErrorFromCode(error.code);
    if (mapped === 'captcha' || mapped === 'rate_limited') return { ok: false, error: mapped };
    console.error('[admin] recovery email failed', { code: error.code });
  }
  return { ok: true, redirectTo: '/admin/recuperar?enviado=1' };
}

const emailLinkSchema = z.union([
  z.object({ kind: z.literal('token_hash'), tokenHash: z.string().min(8).max(512), type: z.enum(['invite', 'recovery', 'email', 'magiclink']) }),
  z.object({ kind: z.literal('code'), code: z.string().min(8).max(512) }),
  z.object({ kind: z.literal('tokens'), accessToken: z.string().min(20).max(8192), refreshToken: z.string().min(8).max(512) }),
]);

/**
 * Finishes an invitation or recovery link (any of the three shapes Supabase can send)
 * and stores the session in httpOnly cookies. The user then sets a password.
 */
export async function completeEmailLink(input: unknown): Promise<AuthResult> {
  const parsed = emailLinkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'link_invalid' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'not_configured' };

  const link = parsed.data;
  const { error } =
    link.kind === 'token_hash'
      ? await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type })
      : link.kind === 'code'
        ? await supabase.auth.exchangeCodeForSession(link.code)
        : await supabase.auth.setSession({ access_token: link.accessToken, refresh_token: link.refreshToken });
  if (error) return { ok: false, error: 'link_invalid' };

  try {
    await resolveStaff(supabase as unknown as StaffLookupClient, { aal: 'aal1' });
  } catch (staffError) {
    await supabase.auth.signOut({ scope: 'local' });
    return { ok: false, error: staffErrorCode(staffError) };
  }
  return { ok: true, redirectTo: '/admin/password' };
}

async function hasVerifiedTotp(supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>) {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return { error: true as const, factor: null };
  const factor = data.totp.find((f) => f.status === 'verified') ?? null;
  return { error: false as const, factor };
}

/** Sets a new password (invitation or recovery). Users with MFA must be at aal2 first. */
export async function setPassword(input: unknown): Promise<AuthResult> {
  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    return { ok: false, error: staffErrorCode(error) };
  }
  const parsed = newPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'invalid' };

  const factors = await hasVerifiedTotp(ctx.supabase);
  if (factors.error) return { ok: false, error: 'generic' };
  if (factors.factor && ctx.aal !== 'aal2') return { ok: false, error: 'mfa_required' };

  const { error } = await ctx.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, error: authErrorFromCode(error.code) };
  return { ok: true, redirectTo: factors.factor ? '/admin' : '/admin/mfa' };
}

export type EnrollResult =
  | { ok: true; factorId: string; qrCode: string; secret: string }
  | { ok: false; error: AuthErrorCode };

/** Starts TOTP enrolment (only when the user has no verified factor yet). */
export async function startTotpEnrollment(): Promise<EnrollResult> {
  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    return { ok: false, error: staffErrorCode(error) };
  }
  const { data: list, error: listError } = await ctx.supabase.auth.mfa.listFactors();
  if (listError) return { ok: false, error: 'generic' };
  if (list.totp.some((f) => f.status === 'verified')) return { ok: false, error: 'forbidden' };

  // Abandoned attempts leave unverified factors behind; clear them first.
  for (const factor of list.all) {
    if (factor.factor_type === 'totp' && factor.status !== 'verified') {
      await ctx.supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await ctx.supabase.auth.mfa.enroll({
    factorType: 'totp',
    issuer: 'Walle',
    friendlyName: `Walle ${new Date().toISOString().slice(0, 19)}`,
  });
  if (error || data.type !== 'totp') return { ok: false, error: 'generic' };
  return { ok: true, factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

const enrollVerifySchema = totpCodeSchema.extend({
  factorId: z.uuid(),
  next: z.string().max(300).optional(),
});

/** Confirms enrolment with the first code; the session becomes aal2. */
export async function verifyTotpEnrollment(input: unknown): Promise<AuthResult> {
  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    return { ok: false, error: staffErrorCode(error) };
  }
  const parsed = enrollVerifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'mfa_invalid' };
  const { error } = await ctx.supabase.auth.mfa.challengeAndVerify({
    factorId: parsed.data.factorId,
    code: parsed.data.code,
  });
  if (error) return { ok: false, error: 'mfa_invalid' };
  return { ok: true, redirectTo: safeAdminNext(parsed.data.next) };
}

const challengeSchema = totpCodeSchema.extend({ next: z.string().max(300).optional() });

/** MFA challenge for users who already have a verified TOTP factor. */
export async function verifyTotpChallenge(input: unknown): Promise<AuthResult> {
  let ctx;
  try {
    ctx = await requireStaff({ aal: 'aal1' });
  } catch (error) {
    return { ok: false, error: staffErrorCode(error) };
  }
  const parsed = challengeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'mfa_invalid' };
  const factors = await hasVerifiedTotp(ctx.supabase);
  if (factors.error || !factors.factor) return { ok: false, error: 'generic' };
  const { error } = await ctx.supabase.auth.mfa.challengeAndVerify({
    factorId: factors.factor.id,
    code: parsed.data.code,
  });
  if (error) return { ok: false, error: 'mfa_invalid' };
  return { ok: true, redirectTo: safeAdminNext(parsed.data.next) };
}

const signOutSchema = z.object({ scope: z.enum(['local', 'global']) });

/** Signs out this device (`local`) or every session of the user (`global`). */
export async function signOut(input: unknown): Promise<AuthResult> {
  const parsed = signOutSchema.safeParse(input);
  const scope = parsed.success ? parsed.data.scope : 'local';
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope });
    // If the global revoke fails, still clear this device's cookies.
    if (error) await supabase.auth.signOut({ scope: 'local' });
  }
  return { ok: true, redirectTo: '/admin/login?estado=salida' };
}
