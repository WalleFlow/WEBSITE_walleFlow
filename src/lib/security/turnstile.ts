import { z } from 'zod';

/*
 * Cloudflare Turnstile server-side verification (Siteverify). Enforced only when the keys are
 * configured (D-017). Checks success, hostname and action (docs/06).
 */

export const TURNSTILE_SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const TURNSTILE_LEAD_ACTION = 'lead';

const siteverifySchema = z.object({
  success: z.boolean(),
  hostname: z.string().optional(),
  action: z.string().optional(),
  'error-codes': z.array(z.string()).optional(),
});

export interface TurnstileVerifyOptions {
  secret: string;
  token: string | undefined;
  remoteIp?: string | null;
  expectedAction: string;
  /** Hostnames accepted in the response (lowercase, no port). */
  allowedHostnames: string[];
  idempotencyKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export type TurnstileFailure =
  | 'missing_token'
  | 'request_failed'
  | 'rejected'
  | 'hostname_mismatch'
  | 'action_mismatch';

export type TurnstileResult =
  | { ok: true }
  | { ok: false; reason: TurnstileFailure; codes?: string[] };

export async function verifyTurnstile(options: TurnstileVerifyOptions): Promise<TurnstileResult> {
  const { secret, token, remoteIp, expectedAction, allowedHostnames } = options;
  if (!token || token.length > 2048) return { ok: false, reason: 'missing_token' };

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set('remoteip', remoteIp);
  if (options.idempotencyKey) body.set('idempotency_key', options.idempotencyKey);

  let payload: unknown;
  try {
    const response = await (options.fetchImpl ?? fetch)(TURNSTILE_SITEVERIFY_URL, {
      method: 'POST',
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(options.timeoutMs ?? 8_000),
    });
    if (!response.ok) return { ok: false, reason: 'request_failed' };
    payload = await response.json();
  } catch {
    return { ok: false, reason: 'request_failed' };
  }

  const parsed = siteverifySchema.safeParse(payload);
  if (!parsed.success) return { ok: false, reason: 'request_failed' };
  const result = parsed.data;
  if (!result.success) {
    return { ok: false, reason: 'rejected', codes: result['error-codes']?.slice(0, 5) };
  }
  const hostname = result.hostname?.toLowerCase();
  if (!hostname || !allowedHostnames.includes(hostname)) {
    return { ok: false, reason: 'hostname_mismatch' };
  }
  if (result.action !== expectedAction) return { ok: false, reason: 'action_mismatch' };
  return { ok: true };
}
