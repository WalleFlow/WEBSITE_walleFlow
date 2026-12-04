import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isAuthorizedCronRequest } from '@/lib/security/cron-auth';

vi.mock('server-only', () => ({}));
const revalidateTag = vi.fn();
vi.mock('next/cache', () => ({ revalidateTag: (...args: unknown[]) => revalidateTag(...args) }));

const insert = vi.fn();
const deleteCalls: string[] = [];
let adminAvailable = true;

interface StoredObject {
  id: string | null;
  name: string;
  created_at: string | null;
}

/** Fake Supabase: tables for heartbeat/purges, `media` rows, `posts` and the media bucket. */
const fake = {
  objects: [] as StoredObject[],
  mediaPaths: new Set<string>(),
  removed: [] as string[],
  listError: false,
  scheduled: [] as { id: string; published_at: string }[],
  postsError: false,
};

function fakeClient() {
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
      select: () => ({
        in: async (_column: string, values: string[]) => ({
          data: values.filter((value) => fake.mediaPaths.has(value)).map((path) => ({ path })),
          error: null,
        }),
      }),
      update: (patch: { status: string }) => {
        let before = '';
        const chain = {
          eq: () => chain,
          lte: (_column: string, value: string) => {
            before = value;
            return chain;
          },
          select: async () => {
            if (fake.postsError) return { data: null, error: { code: 'XX000' } };
            const due = fake.scheduled.filter((post) => post.published_at <= before);
            fake.scheduled = fake.scheduled.filter((post) => post.published_at > before);
            expect(patch).toEqual({ status: 'published' });
            return { data: due.map(({ id }) => ({ id })), error: null };
          },
        };
        return chain;
      },
    }),
    storage: {
      from: () => ({
        list: async (_prefix: string, options: { limit: number; offset: number }) => {
          if (fake.listError) return { data: null, error: { message: 'boom' } };
          const sorted = [...fake.objects].sort((a, b) =>
            (a.created_at ?? '').localeCompare(b.created_at ?? ''),
          );
          return { data: sorted.slice(options.offset, options.offset + options.limit), error: null };
        },
        remove: async (names: string[]) => {
          fake.removed.push(...names);
          fake.objects = fake.objects.filter((object) => !names.includes(object.name));
          return { data: names.map((name) => ({ name })), error: null };
        },
      }),
    },
  };
}

vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => (adminAvailable ? fakeClient() : null),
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
    revalidateTag.mockReset();
    deleteCalls.length = 0;
    adminAvailable = true;
    fake.objects = [];
    fake.mediaPaths = new Set();
    fake.removed = [];
    fake.listError = false;
    fake.scheduled = [];
    fake.postsError = false;
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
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

  it('deletes only unfinalized media objects older than 24 h, and logs counts only', async () => {
    const now = Date.now();
    const iso = (hoursAgo: number) => new Date(now - hoursAgo * 3_600_000).toISOString();
    fake.objects = [
      { id: '1', name: 'orphan-old.png', created_at: iso(48) },
      { id: '2', name: 'kept-old.png', created_at: iso(30) },
      { id: '3', name: 'orphan-recent.png', created_at: iso(2) },
      { id: null, name: 'folder', created_at: null },
    ];
    fake.mediaPaths = new Set(['kept-old.png']);
    const res = await call({ authorization: `Bearer ${SECRET}` });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { orphanMedia: { deleted: number; ok: boolean } };
    expect(body.orphanMedia).toEqual({ deleted: 1, ok: true });
    expect(fake.removed).toEqual(['orphan-old.png']);
    const logged = JSON.stringify((console.info as unknown as { mock: { calls: unknown[] } }).mock.calls);
    expect(logged).not.toContain('orphan-old.png');
  });

  it('caps the deletions per run', async () => {
    const { ORPHAN_DELETE_LIMIT, sweepOrphanMedia } = await import('@/lib/security/heartbeat');
    const old = new Date(Date.now() - 72 * 3_600_000);
    fake.objects = Array.from({ length: ORPHAN_DELETE_LIMIT + 50 }, (_, i) => ({
      id: String(i),
      name: `o-${String(i).padStart(4, '0')}.png`,
      created_at: new Date(old.getTime() + i).toISOString(),
    }));
    const result = await sweepOrphanMedia(fakeClient() as never);
    expect(result.ok).toBe(true);
    expect(result.deleted).toBe(ORPHAN_DELETE_LIMIT);
    expect(fake.objects).toHaveLength(50);
  });

  it('a storage failure never fails the heartbeat', async () => {
    fake.listError = true;
    const res = await call({ authorization: `Bearer ${SECRET}` });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; orphanMedia: { ok: boolean } };
    expect(body.ok).toBe(true);
    expect(body.orphanMedia.ok).toBe(false);
  });

  it('publishes due scheduled posts once and expires the posts cache tags (D-070)', async () => {
    fake.scheduled = [
      { id: 'due', published_at: new Date(Date.now() - 60_000).toISOString() },
      { id: 'future', published_at: new Date(Date.now() + 86_400_000).toISOString() },
    ];
    const first = (await (await call({ authorization: `Bearer ${SECRET}` })).json()) as {
      scheduledPosts: { published: number; ok: boolean };
    };
    expect(first.scheduledPosts).toEqual({ published: 1, ok: true });
    expect(revalidateTag).toHaveBeenCalledWith('posts:en', { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith('posts:es', { expire: 0 });
    expect(fake.scheduled.map((post) => post.id)).toEqual(['future']);

    revalidateTag.mockReset();
    const second = (await (await call({ authorization: `Bearer ${SECRET}` })).json()) as {
      scheduledPosts: { published: number };
    };
    expect(second.scheduledPosts.published).toBe(0);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('a failing scheduled publish never fails the heartbeat', async () => {
    fake.postsError = true;
    const res = await call({ authorization: `Bearer ${SECRET}` });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { scheduledPosts: { ok: boolean } };
    expect(body.scheduledPosts.ok).toBe(false);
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
