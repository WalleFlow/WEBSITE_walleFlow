/*
 * Sliding-window rate limiter over `rate_limit_hits` (docs/06). The store is injected so the
 * logic is testable; `src/app/actions/lead-store.ts` provides the Supabase implementation.
 */

export interface RateLimitStore {
  /** Hits recorded for `key` at or after `since`. Throws on storage errors. */
  countSince(key: string, since: Date): Promise<number>;
  /** Records one hit per key. Throws on storage errors. */
  record(keys: string[], at: Date): Promise<void>;
}

export interface RateLimitRule {
  key: string;
  limit: number;
  windowMs: number;
}

export type RateLimitDecision =
  | { allowed: true; degraded: boolean }
  | { allowed: false; rule: number };

/** Lead form limits: 5 per hour per IP, 3 per day per email. */
export const LEAD_RATE_LIMITS = {
  ip: { limit: 5, windowMs: 60 * 60 * 1_000 },
  email: { limit: 3, windowMs: 24 * 60 * 60 * 1_000 },
} as const;

/**
 * Checks every rule; when all pass, records a hit for each key. A blocked attempt is not
 * recorded (the window is "N accepted submissions"). Storage errors fail open with
 * `degraded: true`: the lead is more valuable than a perfect limit, and the other defences
 * (token, honeypot, Turnstile) still apply. The caller logs the degradation.
 */
export async function consumeRateLimit(
  store: RateLimitStore,
  rules: RateLimitRule[],
  now: Date = new Date(),
): Promise<RateLimitDecision> {
  let counts: number[];
  try {
    counts = await Promise.all(
      rules.map((rule) => store.countSince(rule.key, new Date(now.getTime() - rule.windowMs))),
    );
  } catch {
    return { allowed: true, degraded: true };
  }
  const blocked = rules.findIndex((rule, index) => (counts[index] ?? 0) >= rule.limit);
  if (blocked !== -1) return { allowed: false, rule: blocked };
  try {
    await store.record(
      rules.map((rule) => rule.key),
      now,
    );
  } catch {
    return { allowed: true, degraded: true };
  }
  return { allowed: true, degraded: false };
}
