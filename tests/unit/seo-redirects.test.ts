import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  findRedirect,
  normalizePath,
  resetRedirectCache,
  resolveRedirect,
  sanitizeRules,
  validateDestination,
} from '@/lib/seo/redirects';

const origin = 'https://walleflow.vercel.app';
const BACKSLASH = String.fromCharCode(92);

describe('validateDestination', () => {
  it('accepts same-site paths and absolute https URLs', () => {
    expect(validateDestination('/solutions')).toBe('/solutions');
    expect(validateDestination('/es/seguridad?x=1#a')).toBe('/es/seguridad?x=1#a');
    expect(validateDestination('https://walleflow.com/about')).toBe('https://walleflow.com/about');
  });

  it('rejects open-redirect and injection tricks', () => {
    expect(validateDestination('//evil.example')).toBeNull();
    expect(validateDestination(`/${BACKSLASH}evil.example`)).toBeNull();
    expect(validateDestination('http://evil.example')).toBeNull();
    expect(validateDestination('javascript:alert(1)')).toBeNull();
    expect(validateDestination('data:text/html,hi')).toBeNull();
    expect(validateDestination('https://user:pass@evil.example')).toBeNull();
    expect(validateDestination(`/ok${String.fromCharCode(10)}Set-Cookie: x=1`)).toBeNull();
    expect(validateDestination('/with space')).toBeNull();
    expect(validateDestination('relative/path')).toBeNull();
    expect(validateDestination('')).toBeNull();
  });
});

describe('rules', () => {
  it('normalizes trailing slashes and strips the query', () => {
    expect(normalizePath('/old/')).toBe('/old');
    expect(normalizePath('/old?x=1')).toBe('/old');
    expect(normalizePath('/')).toBe('/');
  });

  it('drops invalid rows, reserved sources and unsafe destinations', () => {
    const rules = sanitizeRules([
      { source: '/old', destination: '/new', permanent: true },
      { source: '/admin', destination: '/x', permanent: true },
      { source: '/api/track', destination: '/x', permanent: true },
      { source: '/bad', destination: '//evil.example', permanent: true },
      { source: 'no-slash', destination: '/x', permanent: true },
      { nope: true },
    ]);
    expect(rules).toEqual([{ source: '/old', destination: '/new', permanent: true }]);
  });

  it('resolves exact matches with the right status', () => {
    const rules = sanitizeRules([
      { source: '/old', destination: '/new', permanent: true },
      { source: '/promo', destination: 'https://walleflow.com/contact', permanent: false },
    ]);
    expect(resolveRedirect('/old', rules, origin)).toEqual({ destination: '/new', status: 301 });
    expect(resolveRedirect('/old/', rules, origin)).toEqual({ destination: '/new', status: 301 });
    expect(resolveRedirect('/promo', rules, origin)).toEqual({
      destination: 'https://walleflow.com/contact',
      status: 302,
    });
    expect(resolveRedirect('/other', rules, origin)).toBeNull();
    expect(resolveRedirect('/OLD', rules, origin)).toBeNull();
  });

  it('collapses chains and refuses loops', () => {
    const chain = sanitizeRules([
      { source: '/a', destination: '/b', permanent: true },
      { source: '/b', destination: '/c', permanent: false },
    ]);
    expect(resolveRedirect('/a', chain, origin)).toEqual({ destination: '/c', status: 302 });

    const loop = sanitizeRules([
      { source: '/a', destination: '/b', permanent: true },
      { source: '/b', destination: `${origin}/a`, permanent: true },
    ]);
    expect(resolveRedirect('/a', loop, origin)).toBeNull();

    const self = sanitizeRules([{ source: '/a', destination: '/a/', permanent: true }]);
    expect(resolveRedirect('/a', self, origin)).toBeNull();
  });
});

describe('findRedirect', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    resetRedirectCache();
  });

  it('returns nothing (no request) when Supabase env is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    expect(await findRedirect('/old', origin)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('never throws when the database fails', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://abc.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(findRedirect('/old', origin)).resolves.toBeNull();
  });

  it('applies active rows from the database', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://abc.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([{ source: '/old', destination: '/about', permanent: true }]), {
          status: 200,
        }),
      ),
    );
    expect(await findRedirect('/old', origin)).toEqual({ destination: '/about', status: 301 });
  });
});
