import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

vi.mock('server-only', () => ({}));

const insert = vi.fn();
const deleteCalls: string[] = [];
let adminAvailable = true;

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => {
    if (!adminAvailable) return null;
    return {
      from: (table: string) => ({
        insert: async (row: unknown) => {
          insert(table, row);
          return { error: null };
        },
        delete: () => {
          deleteCalls.push(table);
          const chain = {
            eq: () => chain,
            lt: async () => ({ error: null }),
          };
          return chain;
        },
      }),
    };
  },
}));

const SECRET = 'test-secret-that-is-at-least-32-characters-long';

describe('isAuthorizedCronRequest', () => {
  it('accepts only the exact bearer token', () => {
    expect(isAuthorizedCronRequest(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(isAuthorizedCronRequest(null, SECRET)).toBe(false);
    expect(isAuthorizedCronRequest('', SECRET)).toBe(false);
    expect(isAuthorizedCronRequest(SECRET, SECRET)).toBe(false);
    expect(isAuthorizedCronRequest(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(isAuthorizedCronRequest(`bearer ${SECRET}`, SECRET)).toBe(false);
    expect(isAuthorizedCronRequest('Bearer ', '')).toBe(false);
  });

  it('handles inputs of any length without throwing (fixed-length digests)', () => {
    expect(isAuthorizedCronRequest('x'.repeat(10_000), SECRET)).toBe(false);
    expect(isAuthorizedCronRequest('Bearer a', SECRET)).toBe(false);
  });
});

describe('GET /api/cron/heartbeat', () => {
  beforeEach(() => {
    insert.mockReset();
    deleteCalls.length = 0;
    adminAvailable = true;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubEnv('CRON_SECRET', SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  const call = async (headers: Record<string, string> = {}) => {
    const { GET } = await import('@/app/api/cron/heartbeat/route');
    return GET(new Request('http://localhost/api/cron/heartbeat', { headers }));
  };

  it('returns 401 without the secret', async () => {
    const res = await call();
    expect(res.status).toBe(401);
    expect(insert).not.toHaveBeenCalled();
  });

  it('returns 401 with a wrong secret', async () => {
    const res = await call({ authorization: 'Bearer wrong' });
    expect(res.status).toBe(401);
    expect(insert).not.toHaveBeenCalled();
  });

  it('returns 503 when CRON_SECRET is not configured', async () => {
    vi.stubEnv('CRON_SECRET', '');
    const res = await call({ authorization: 'Bearer ' });
    expect(res.status).toBe(503);
  });

  it('returns 503 when Supabase is not configured', async () => {
    adminAvailable = false;
    const res = await call({ authorization: `Bearer ${SECRET}` });
    expect(res.status).toBe(503);
  });

  it('writes a heartbeat and purges old rows with the secret', async () => {
    const res = await call({ authorization: `Bearer ${SECRET}` });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = (await res.json()) as { ok: boolean; at: string; purged: boolean };
    expect(body.ok).toBe(true);
    expect(body.purged).toBe(true);
    expect(Number.isNaN(Date.parse(body.at))).toBe(false);
    expect(insert).toHaveBeenCalledWith(
      'heartbeat',
      expect.objectContaining({ source: 'vercel-cron' }),
    );
    expect(deleteCalls.sort()).toEqual(['heartbeat', 'leads', 'rate_limit_hits']);
  });

  it('returns 405 for other methods', async () => {
    const route = await import('@/app/api/cron/heartbeat/route');
    for (const handler of [route.POST, route.PUT, route.PATCH, route.DELETE]) {
      const res = handler();
      expect(res.status).toBe(405);
      expect(res.headers.get('allow')).toBe('GET');
    }
  });
});
