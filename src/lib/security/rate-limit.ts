/*
 * Sliding-window rate limiter over `rate_limit_hits` (docs/06, SA-009). The check and the
 * write happen atomically in Postgres (`public.consume_rate_limit`, advisory lock per key), so
 * a concurrent burst cannot exceed the limit. The store is injected so the logic is testable;
 * `src/app/actions/lead-store.ts` provides the Supabase implementation.
 */

export interface RateLimitStore {
  /**
   * Atomically checks every rule and, only when all pass, records one hit per key.
   * Returns -1 when allowed, otherwise the index of the first blocking rule (nothing is
   * recorded). Throws on storage errors.
   */
  consume(rules: readonly RateLimitRule[]): Promise<number>;
}

export interface RateLimitRule {
  key: string;
  limit: number;
  windowMs: number;
}

export type RateLimitDecision =
  | { allowed: true; degraded: boolean }
  | { allowed: false; rule: number };

/** Lead form limits: 5 per hour per IP (IPv6 grouped by /64), 3 per day per email. */
export const LEAD_RATE_LIMITS = {
  ip: { limit: 5, windowMs: 60 * 60 * 1_000 },
  email: { limit: 3, windowMs: 24 * 60 * 60 * 1_000 },
} as const;

/**
 * Global cap on lead auto-replies (SA-005): at most 30 per hour across the whole site, so the
 * form can never become a high-volume relay even if every other defence is bypassed.
 */
export const AUTO_REPLY_RATE_LIMIT = {
  key: 'lead:auto-reply:global',
  limit: 30,
  windowMs: 60 * 60 * 1_000,
} as const;

/**
 * Applies the rules. A blocked attempt is not recorded (the window is "N accepted
 * submissions"). Storage errors fail open with `degraded: true` (D-041): the lead is more
 * valuable than a perfect limit, and the other defences (token, honeypot, Turnstile) still
 * apply. The caller logs the degradation.
 */
export async function consumeRateLimit(
  store: RateLimitStore,
  rules: RateLimitRule[],
): Promise<RateLimitDecision> {
  let blocked: number;
  try {
    blocked = await store.consume(rules);
  } catch {
    return { allowed: true, degraded: true };
  }
  if (Number.isInteger(blocked) && blocked >= 0 && blocked < rules.length) {
    return { allowed: false, rule: blocked };
  }
  return { allowed: true, degraded: false };
}
