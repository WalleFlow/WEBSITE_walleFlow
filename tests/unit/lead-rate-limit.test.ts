import { describe, expect, it, vi } from 'vitest';
import { rateLimitIdentity } from '@/lib/security/client-ip';
import { leadRateLimitKeys, saltedHash } from '@/lib/security/hash';
import {
  AUTO_REPLY_RATE_LIMIT,
  LEAD_RATE_LIMITS,
  consumeRateLimit,
  type RateLimitRule,
  type RateLimitStore,
} from '@/lib/security/rate-limit';

vi.mock('server-only', () => ({}));

/**
 * In-memory store with the same semantics as `public.consume_rate_limit`: check every rule,
 * record one hit per key only when all pass, return -1 or the blocking rule index.
 */
function memoryStore(options: { fail?: boolean } = {}) {
  const hits: { key: string; at: number }[] = [];
  let clock = Date.parse('2026-12-04T12:00:00Z');
  const store: RateLimitStore = {
    async consume(rules) {
      if (options.fail) throw new Error('db down');
      const blocked = rules.findIndex(
        (rule) =>
          hits.filter((hit) => hit.key === rule.key && hit.at >= clock - rule.windowMs).length >=
          rule.limit,
      );
      if (blocked !== -1) return blocked;
      for (const rule of rules) hits.push({ key: rule.key, at: clock });
      return -1;
    },
  };
  return {
    store,
    hits,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

const HOUR = 60 * 60 * 1_000;
const rules = (ip: string, email: string): RateLimitRule[] => [
  { key: ip, ...LEAD_RATE_LIMITS.ip },
  { key: email, ...LEAD_RATE_LIMITS.email },
];

describe('consumeRateLimit', () => {
  it('allows 5 submissions per hour per IP, then blocks', async () => {
    const { store, advance } = memoryStore();
    for (let i = 0; i < 5; i += 1) {
      const decision = await consumeRateLimit(store, rules('ip:a', `email:${i}`));
      expect(decision).toEqual({ allowed: true, degraded: false });
    }
    expect(await consumeRateLimit(store, rules('ip:a', 'email:new'))).toEqual({
      allowed: false,
      rule: 0,
    });
    // The window slides: an hour later the IP may submit again.
    advance(HOUR + 1);
    expect((await consumeRateLimit(store, rules('ip:a', 'email:new'))).allowed).toBe(true);
  });

  it('allows 3 submissions per day per email across IPs', async () => {
    const { store, advance } = memoryStore();
    for (let i = 0; i < 3; i += 1) {
      expect((await consumeRateLimit(store, rules(`ip:${i}`, 'email:x'))).allowed).toBe(true);
    }
    expect(await consumeRateLimit(store, rules('ip:9', 'email:x'))).toEqual({
      allowed: false,
      rule: 1,
    });
    advance(24 * HOUR + 1);
    expect((await consumeRateLimit(store, rules('ip:9', 'email:x'))).allowed).toBe(true);
  });

  it('does not record blocked attempts', async () => {
    const { store, hits } = memoryStore();
    for (let i = 0; i < 4; i += 1) await consumeRateLimit(store, rules(`ip:${i}`, 'email:y'));
    expect(hits.filter((hit) => hit.key === 'email:y')).toHaveLength(3);
  });

  it('fails open (degraded) when the store is unavailable (D-041)', async () => {
    expect(await consumeRateLimit(memoryStore({ fail: true }).store, rules('a', 'b'))).toEqual({
      allowed: true,
      degraded: true,
    });
  });

  it('treats an out-of-range answer from the store as allowed', async () => {
    const store: RateLimitStore = { consume: async () => 7 };
    expect(await consumeRateLimit(store, rules('a', 'b'))).toEqual({ allowed: true, degraded: false });
  });

  it('caps auto-replies globally at 30 per hour with a fixed key', async () => {
    const { store } = memoryStore();
    const cap = [{ ...AUTO_REPLY_RATE_LIMIT }];
    expect(AUTO_REPLY_RATE_LIMIT).toMatchObject({ limit: 30, windowMs: HOUR });
    for (let i = 0; i < 30; i += 1) expect((await consumeRateLimit(store, cap)).allowed).toBe(true);
    expect(await consumeRateLimit(store, cap)).toEqual({ allowed: false, rule: 0 });
  });
});

describe('supabaseRateLimitStore (mocked client)', () => {
  type RpcArgs = { p_keys: string[]; p_window_seconds: number[]; p_limits: number[] };

  async function storeWith(result: { data: unknown; error: { code: string } | null }) {
    const { supabaseRateLimitStore } = await import('@/app/actions/lead-store');
    const rpc = vi.fn<(name: string, args: RpcArgs) => Promise<typeof result>>(async () => result);
    const db = { rpc } as unknown as Parameters<typeof supabaseRateLimitStore>[0];
    return { store: supabaseRateLimitStore(db), rpc };
  }

  it('makes one atomic RPC with keys, windows in seconds and limits', async () => {
    const { store, rpc } = await storeWith({ data: -1, error: null });
    const decision = await consumeRateLimit(store, rules('lead:ip:x', 'lead:email:y'));
    expect(decision).toEqual({ allowed: true, degraded: false });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith('consume_rate_limit', {
      p_keys: ['lead:ip:x', 'lead:email:y'],
      p_window_seconds: [3600, 86400],
      p_limits: [5, 3],
    });
  });

  it('maps the blocking rule index returned by Postgres', async () => {
    const { store } = await storeWith({ data: 1, error: null });
    expect(await consumeRateLimit(store, rules('a', 'b'))).toEqual({ allowed: false, rule: 1 });
  });

  it('fails open when the RPC errors or answers something unexpected', async () => {
    const failing = await storeWith({ data: null, error: { code: 'PGRST202' } });
    expect(await consumeRateLimit(failing.store, rules('a', 'b'))).toEqual({
      allowed: true,
      degraded: true,
    });
    const odd = await storeWith({ data: 'x', error: null });
    expect(await consumeRateLimit(odd.store, rules('a', 'b'))).toEqual({
      allowed: true,
      degraded: true,
    });
  });
});

describe('rateLimitIdentity (SA-009)', () => {
  it('keeps IPv4 unchanged', () => {
    expect(rateLimitIdentity('203.0.113.7')).toBe('203.0.113.7');
    expect(rateLimitIdentity(' 198.51.100.1 ')).toBe('198.51.100.1');
  });

  it('groups IPv6 addresses by /64', () => {
    const a = rateLimitIdentity('2001:db8:85a3:12:1:2:3:4');
    const b = rateLimitIdentity('2001:0db8:85a3:0012:ffff:eeee:dddd:cccc');
    expect(a).toBe('2001:db8:85a3:12::/64');
    expect(b).toBe(a);
    expect(rateLimitIdentity('2001:DB8:85A3:12::1')).toBe(a);
    expect(rateLimitIdentity('2001:db8:85a3:13::1')).not.toBe(a);
  });

  it('expands compressed forms', () => {
    expect(rateLimitIdentity('::1')).toBe('0:0:0:0::/64');
    expect(rateLimitIdentity('2001:db8::')).toBe('2001:db8:0:0::/64');
    expect(rateLimitIdentity('fe80::1:2:3:4')).toBe('fe80:0:0:0::/64');
  });

  it('turns IPv4-mapped IPv6 into the plain IPv4 address', () => {
    expect(rateLimitIdentity('::ffff:203.0.113.7')).toBe('203.0.113.7');
    expect(rateLimitIdentity('::FFFF:cb00:7107')).toBe('203.0.113.7');
    expect(rateLimitIdentity('0:0:0:0:0:ffff:203.0.113.7')).toBe('203.0.113.7');
  });

  it('returns unparseable input unchanged (own bucket)', () => {
    expect(rateLimitIdentity('unknown')).toBe('unknown');
    expect(rateLimitIdentity('1:2:3')).toBe('1:2:3');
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

  it('uses one IP key for every address of the same IPv6 /64', () => {
    const a = leadRateLimitKeys('salt-1', '2001:db8:1:2::a', 'x@y.z').ip;
    const b = leadRateLimitKeys('salt-1', '2001:db8:1:2:ffff::b', 'x@y.z').ip;
    expect(a).toBe(b);
    expect(a).toBe(`lead:ip:${saltedHash('salt-1', '2001:db8:1:2::/64')}`);
  });
});
