import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { isSameOriginRequest } from '@/lib/security/same-origin';

/* SA-012: the forced sign-out is POST-only and same-origin only. */

const signOut = vi.fn<(options: unknown) => Promise<{ error: null }>>(async () => ({ error: null }));
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: async () => ({ auth: { signOut } }),
}));

const route = await import('@/app/admin/auth/signout/route');

function post(headers: Record<string, string>, body = 'reason=inactive') {
  return new NextRequest('https://walle.test/admin/auth/signout', {
    method: 'POST',
    headers: { host: 'walle.test', 'content-type': 'application/x-www-form-urlencoded', ...headers },
    body,
  });
}

beforeEach(() => {
  signOut.mockClear();
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://walleflow.com');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('isSameOriginRequest', () => {
  it('accepts the request host or the configured site origin', () => {
    expect(isSameOriginRequest(new Headers({ host: 'walle.test', origin: 'https://walle.test' }))).toBe(true);
    expect(isSameOriginRequest(new Headers({ host: 'x.vercel.app', origin: 'https://walleflow.com' }))).toBe(true);
  });

  it('rejects other origins, cross-site fetch metadata and a null origin', () => {
    expect(isSameOriginRequest(new Headers({ host: 'walle.test', origin: 'https://evil.test' }))).toBe(false);
    expect(
      isSameOriginRequest(
        new Headers({ host: 'walle.test', origin: 'https://walle.test', 'sec-fetch-site': 'cross-site' }),
      ),
    ).toBe(false);
    expect(isSameOriginRequest(new Headers({ host: 'walle.test', origin: 'null' }))).toBe(false);
    expect(isSameOriginRequest(new Headers({ host: 'walle.test' }))).toBe(false);
  });

  it('without Origin accepts only Sec-Fetch-Site: same-origin', () => {
    expect(isSameOriginRequest(new Headers({ host: 'walle.test', 'sec-fetch-site': 'same-origin' }))).toBe(true);
    expect(isSameOriginRequest(new Headers({ host: 'walle.test', 'sec-fetch-site': 'same-site' }))).toBe(false);
  });
});

describe('/admin/auth/signout', () => {
  it.each(['GET', 'HEAD', 'PUT', 'PATCH', 'DELETE'] as const)('%s → 405 without signing out', (method) => {
    const response = route[method]();
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect(signOut).not.toHaveBeenCalled();
  });

  it('a cross-site POST is refused (403) and the session is kept', async () => {
    const response = await route.POST(post({ origin: 'https://evil.test' }));
    expect(response.status).toBe(403);
    expect(signOut).not.toHaveBeenCalled();
  });

  it('a same-origin POST signs out and redirects to the login with the reason', async () => {
    const response = await route.POST(post({ origin: 'https://walle.test', 'sec-fetch-site': 'same-origin' }));
    expect(response.status).toBe(303);
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(response.headers.get('location')).toBe('https://walle.test/admin/login?error=inactive');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it('ignores unknown reasons', async () => {
    const response = await route.POST(post({ origin: 'https://walle.test' }, 'reason=%3Cscript%3E'));
    expect(response.headers.get('location')).toBe('https://walle.test/admin/login');
  });
});
