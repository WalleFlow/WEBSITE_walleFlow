import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDefaultFaqs,
  getDefaultPageContent,
  getDefaultSection,
  getDefaultSeo,
} from '@/content/defaults/content';
import { defaultSiteSettings } from '@/content/defaults/settings';
import {
  getFaqs,
  getLegalDocument,
  getPageContent,
  getPosts,
  getSection,
  getSeo,
  getSettings,
} from '@/lib/content';

const SUPABASE_URL = 'https://example-project.supabase.co';

type Handler = (url: URL, init: RequestInit | undefined) => Response;

/** Stubs global fetch; answers PostgREST requests with `handler`. */
function mockFetch(handler: Handler) {
  const spy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(
      typeof input === 'string' ? input : input instanceof URL ? input : input.url,
    );
    return handler(url, init);
  });
  vi.stubGlobal('fetch', spy);
  return spy;
}

/** PostgREST-like JSON: an object for `.maybeSingle()`/`.single()`, else an array. */
function rows(data: unknown[], init: RequestInit | undefined): Response {
  const headers = new Headers(init?.headers);
  const wantsObject = (headers.get('accept') ?? '').includes('vnd.pgrst.object');
  const body = wantsObject ? (data[0] ?? null) : data;
  if (wantsObject && data.length === 0) {
    return Response.json(
      { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' },
      { status: 406 },
    );
  }
  return Response.json(body, { status: 200 });
}

const dbError = () =>
  Response.json(
    { code: '57P01', message: 'terminating connection', details: null, hint: null },
    { status: 503 },
  );

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('without Supabase env vars', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '');
  });

  it('returns every default without making a network call', async () => {
    const spy = mockFetch(() => {
      throw new Error('network must not be used');
    });
    expect(await getSection('home', 'hero', 'en')).toEqual(getDefaultSection('home', 'hero', 'en'));
    expect(await getPageContent('about', 'es')).toEqual(getDefaultPageContent('about', 'es'));
    expect(await getFaqs('en', { scope: 'home' })).toEqual(getDefaultFaqs('en', { scope: 'home' }));
    expect(await getSeo('contact', 'es')).toEqual(getDefaultSeo('contact', 'es'));
    expect(await getSettings()).toEqual(defaultSiteSettings);
    expect(await getPosts('en')).toEqual([]);
    const legal = await getLegalDocument('privacy', 'en');
    expect(legal.version).toBe('1.0');
    expect(legal.title).toBe('Privacy Policy');
    expect(legal.bodyMd.length).toBeGreaterThan(100);
    const refunds = await getLegalDocument('refunds', 'es');
    expect(refunds.title).toBe('Política de reembolsos');
    expect(refunds.effectiveDate).toBe('2026-12-18');
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('with Supabase env vars', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', SUPABASE_URL);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test_only');
  });

  it('falls back to defaults when Supabase returns an error', async () => {
    const spy = mockFetch(() => dbError());
    expect(await getSection('home', 'hero', 'en')).toEqual(getDefaultSection('home', 'hero', 'en'));
    expect(await getFaqs('es')).toEqual(getDefaultFaqs('es'));
    expect(await getSeo('home', 'en')).toEqual(getDefaultSeo('home', 'en'));
    expect(await getSettings()).toEqual(defaultSiteSettings);
    expect((await getLegalDocument('terms', 'es')).version).toBe('1.0');
    expect(spy).toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });

  it('falls back to defaults when the request throws', async () => {
    mockFetch(() => {
      throw new TypeError('fetch failed');
    });
    expect(await getSection('security', 'hero', 'es')).toEqual(
      getDefaultSection('security', 'hero', 'es'),
    );
    expect(await getSettings()).toEqual(defaultSiteSettings);
  });

  it('falls back to defaults when a row is missing', async () => {
    mockFetch((_url, init) => rows([], init));
    expect(await getSection('contact', 'hero', 'en')).toEqual(
      getDefaultSection('contact', 'hero', 'en'),
    );
    expect(await getSeo('about', 'es')).toEqual(getDefaultSeo('about', 'es'));
    expect(await getSettings()).toEqual(defaultSiteSettings);
  });

  it('falls back to defaults when a row is invalid', async () => {
    mockFetch((url, init) => {
      if (url.pathname.endsWith('/content_sections')) {
        return rows([{ section: 'hero', data: { title: 42 } }], init);
      }
      if (url.pathname.endsWith('/faqs')) {
        return rows(
          [
            {
              translation_key: 'x',
              locale: 'en',
              question: '',
              answer_md: 'a',
              sort: 1,
              show_on_home: true,
              pages: [],
            },
          ],
          init,
        );
      }
      if (url.pathname.endsWith('/seo_pages')) {
        return rows(
          [
            {
              title: 'x'.repeat(200),
              description: 'd',
              noindex: false,
              canonical: null,
              og_image_path: null,
            },
          ],
          init,
        );
      }
      if (url.pathname.endsWith('/site_settings')) {
        return rows([{ data: { siteName: 'Walle' } }], init);
      }
      return rows([], init);
    });
    expect(await getSection('home', 'hero', 'en')).toEqual(getDefaultSection('home', 'hero', 'en'));
    expect(await getFaqs('en')).toEqual(getDefaultFaqs('en'));
    expect(await getSeo('home', 'en')).toEqual(getDefaultSeo('home', 'en'));
    expect(await getSettings()).toEqual(defaultSiteSettings);
  });

  it('returns valid rows from the database', async () => {
    const hero = {
      ...getDefaultSection('home', 'hero', 'en'),
      lead: 'Edited from the admin.',
    };
    const settingsRow = { ...defaultSiteSettings, whatsapp: '+13055550100' };
    const spy = mockFetch((url, init) => {
      if (url.pathname.endsWith('/content_sections'))
        return rows([{ section: 'hero', data: hero }], init);
      if (url.pathname.endsWith('/faqs')) {
        return rows(
          [
            {
              translation_key: 'k',
              locale: 'en',
              question: 'Q?',
              answer_md: 'A.',
              sort: 1,
              show_on_home: true,
              pages: ['rentals'],
            },
          ],
          init,
        );
      }
      if (url.pathname.endsWith('/seo_pages')) {
        return rows(
          [{ title: 'T', description: 'D', noindex: true, canonical: null, og_image_path: null }],
          init,
        );
      }
      if (url.pathname.endsWith('/site_settings')) return rows([{ data: settingsRow }], init);
      if (url.pathname.endsWith('/legal_documents')) {
        return rows(
          [
            {
              doc_key: 'terms',
              locale: 'en',
              version: '1.1',
              effective_date: '2027-01-01',
              body_md: '# Terms',
            },
          ],
          init,
        );
      }
      return rows([], init);
    });

    expect(await getSection('home', 'hero', 'en')).toEqual(hero);
    const page = await getPageContent('home', 'en');
    expect(page.hero).toEqual(hero);
    // Sections without a row fall back individually.
    expect(page.wait).toEqual(getDefaultSection('home', 'wait', 'en'));
    expect(await getFaqs('en', { scope: 'page', page: 'rentals' })).toEqual([
      {
        translationKey: 'k',
        locale: 'en',
        question: 'Q?',
        answer: 'A.',
        sort: 1,
        showOnHome: true,
        pages: ['rentals'],
      },
    ]);
    expect(await getSeo('home', 'en')).toEqual({
      title: 'T',
      description: 'D',
      noindex: true,
      canonical: null,
      ogImagePath: null,
    });
    expect(await getSettings()).toEqual(settingsRow);
    expect(await getLegalDocument('terms', 'en')).toEqual({
      docKey: 'terms',
      locale: 'en',
      title: 'Terms of Service',
      version: '1.1',
      effectiveDate: '2027-01-01',
      bodyMd: '# Terms',
    });

    // Requests only ask for published content and carry the publishable key.
    const contentCall = spy.mock.calls.find(([input]) =>
      String(input).includes('/content_sections'),
    );
    expect(String(contentCall?.[0])).toContain('status=eq.published');
    const faqCall = spy.mock.calls.find(([input]) => String(input).includes('/faqs'));
    expect(String(faqCall?.[0])).toContain('is_published=eq.true');
    expect(String(faqCall?.[0])).toContain('pages=cs.');
  });
});
