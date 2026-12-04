import { describe, expect, it } from 'vitest';
import { leadRateLimitKeys, saltedHash } from '@/lib/security/hash';
import {
  LEAD_RATE_LIMITS,
  consumeRateLimit,
  type RateLimitRule,
  type RateLimitStore,
} from '@/lib/security/rate-limit';

/** In-memory store with the same semantics as rate_limit_hits. */
function memoryStore(options: { failCount?: boolean; failRecord?: boolean } = {}) {
  const hits: { key: string; at: number }[] = [];
  const store: RateLimitStore = {
    async countSince(key, since) {
      if (options.failCount) throw new Error('db down');
      return hits.filter((hit) => hit.key === key && hit.at >= since.getTime()).length;
    },
    async record(keys, at) {
      if (options.failRecord) throw new Error('db down');
      for (const key of keys) hits.push({ key, at: at.getTime() });
    },
  };
  return { store, hits };
}

const HOUR = 60 * 60 * 1_000;
const rules = (ip: string, email: string): RateLimitRule[] => [
  { key: ip, ...LEAD_RATE_LIMITS.ip },
  { key: email, ...LEAD_RATE_LIMITS.email },
];

describe('consumeRateLimit', () => {
  it('allows 5 submissions per hour per IP, then blocks', async () => {
    const { store } = memoryStore();
    const now = new Date('2026-12-04T12:00:00Z');
    for (let i = 0; i < 5; i += 1) {
      const decision = await consumeRateLimit(store, rules('ip:a', `email:${i}`), now);
      expect(decision).toEqual({ allowed: true, degraded: false });
    }
    expect(await consumeRateLimit(store, rules('ip:a', 'email:new'), now)).toEqual({
      allowed: false,
      rule: 0,
    });
    // The window slides: an hour later the IP may submit again.
    const later = new Date(now.getTime() + HOUR + 1);
    expect((await consumeRateLimit(store, rules('ip:a', 'email:new'), later)).allowed).toBe(true);
  });

  it('allows 3 submissions per day per email across IPs', async () => {
    const { store } = memoryStore();
    const now = new Date('2026-12-04T12:00:00Z');
    for (let i = 0; i < 3; i += 1) {
      expect((await consumeRateLimit(store, rules(`ip:${i}`, 'email:x'), now)).allowed).toBe(true);
    }
    expect(await consumeRateLimit(store, rules('ip:9', 'email:x'), now)).toEqual({
      allowed: false,
      rule: 1,
    });
    const nextDay = new Date(now.getTime() + 24 * HOUR + 1);
    expect((await consumeRateLimit(store, rules('ip:9', 'email:x'), nextDay)).allowed).toBe(true);
  });

  it('does not record blocked attempts', async () => {
    const { store, hits } = memoryStore();
    const now = new Date();
    for (let i = 0; i < 4; i += 1) await consumeRateLimit(store, rules(`ip:${i}`, 'email:y'), now);
    expect(hits.filter((hit) => hit.key === 'email:y')).toHaveLength(3);
  });

  it('fails open (degraded) when the store is unavailable', async () => {
    expect(await consumeRateLimit(memoryStore({ failCount: true }).store, rules('a', 'b'))).toEqual({
      allowed: true,
      degraded: true,
    });
    expect(await consumeRateLimit(memoryStore({ failRecord: true }).store, rules('a', 'b'))).toEqual({
      allowed: true,
      degraded: true,
    });
  });
});

describe('rate-limit keys', () => {
  it('hash IP and normalized email with the salt, never storing them in clear', () => {
    const keys = leadRateLimitKeys('salt-1', '203.0.113.7', ' Ana@Example.com ');
    expect(keys.ip).toBe(`lead:ip:${saltedHash('salt-1', '203.0.113.7')}`);
    expect(keys.email).toBe(`lead:email:${saltedHash('salt-1', 'ana@example.com')}`);
    expect(keys.ip).not.toContain('203.0.113.7');
    expect(keys.email).not.toContain('example');
    expect(leadRateLimitKeys('salt-2', '203.0.113.7', 'x@y.z').ip).not.toBe(keys.ip);
    expect(keys.ip.length).toBeLessThanOrEqual(200);
  });
});
