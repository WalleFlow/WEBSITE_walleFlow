/**
 * RLS integration tests against the real Supabase project (`npm run test:db`).
 * Every assertion uses the PUBLISHABLE key (role `anon`). The secret key, when
 * present, is only used to create and remove temporary draft fixtures so that
 * "anon cannot read drafts" is proven with real rows. Values are never printed.
 * Without the env vars the whole suite is skipped.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/lib/supabase/database.types';

type Table = keyof Database['public']['Tables'];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const secretKey = process.env.SUPABASE_SECRET_KEY ?? '';
const hasPublic = url !== '' && publishableKey !== '';
const hasSecret = hasPublic && secretKey !== '';

const clientOptions = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  db: { retry: false },
} as const;

const anon = (): SupabaseClient<Database> =>
  createClient<Database>(url, publishableKey, clientOptions);
const service = (): SupabaseClient<Database> =>
  createClient<Database>(url, secretKey, clientOptions);

const FIXTURE = 'zz-rls-test';
const NIL_UUID = '00000000-0000-0000-0000-000000000000';

/** A plausible row per table, so a rejection comes from permissions, not constraints. */
const insertRows: Record<Table, Record<string, unknown>> = {
  profiles: { id: NIL_UUID, email: 'x@example.com', role: 'admin' },
  site_settings: { id: 1, data: {} },
  private_settings: { id: 1, data: {} },
  content_sections: { page: FIXTURE, section: 'hero', locale: 'en', status: 'published', data: {} },
  faqs: {
    translation_key: FIXTURE,
    locale: 'en',
    question: 'Q',
    answer_md: 'A',
    is_published: true,
  },
  posts: { translation_key: FIXTURE, locale: 'en', slug: FIXTURE, title: 'T' },
  landing_pages: { translation_key: FIXTURE, locale: 'en', slug: FIXTURE, internal_name: 'x' },
  legal_documents: {
    doc_key: 'terms',
    locale: 'en',
    version: '9.9',
    effective_date: '2030-01-01',
    body_md: 'x',
  },
  seo_pages: { route_key: FIXTURE, locale: 'en', title: 'T', description: 'D' },
  redirects: { source: `/${FIXTURE}`, destination: '/' },
  media: { path: `${FIXTURE}.png`, mime: 'image/png', size_bytes: 10 },
  leads: {
    name: 'Test',
    email: 'test@example.com',
    company: 'Test',
    business_type: 'other',
    monthly_volume: 'not-sure',
    locale: 'en',
    consent_privacy: true,
  },
  lead_notes: { lead_id: NIL_UUID, body: 'x' },
  audit_log: { action: 'insert', entity: 'x' },
  rate_limit_hits: { key: FIXTURE },
  heartbeat: { source: 'manual' },
};

/** A column that exists in each table, for update attempts. */
const updatePatch: Record<Table, Record<string, unknown>> = {
  profiles: { full_name: 'x' },
  site_settings: { data: {} },
  private_settings: { data: { leadRecipients: ['attacker@example.com'] } },
  content_sections: { data: {} },
  faqs: { question: 'x' },
  posts: { title: 'x' },
  landing_pages: { internal_name: 'x' },
  legal_documents: { body_md: 'x' },
  seo_pages: { title: 'x' },
  redirects: { destination: '/x' },
  media: { alt_en: 'x' },
  leads: { status: 'won' },
  lead_notes: { body: 'x' },
  audit_log: { action: 'x' },
  rate_limit_hits: { key: 'x' },
  heartbeat: { source: 'x' },
};

const allTables = Object.keys(insertRows) as Table[];
const privateTables: Table[] = [
  'leads',
  'lead_notes',
  'profiles',
  'audit_log',
  'private_settings',
  'rate_limit_hits',
  'heartbeat',
];

describe.skipIf(!hasPublic)('RLS with the publishable key (anon)', () => {
  describe('private tables are not readable', () => {
    for (const table of privateTables) {
      it(`cannot read ${table}`, async () => {
        const { data, error } = await anon().from(table).select('*').limit(1);
        // Privileges are revoked for anon: PostgREST answers 42501 (permission denied).
        expect(error?.code).toBe('42501');
        expect(data).toBeNull();
      });
    }
  });

  describe('no table is writable', () => {
    for (const table of allTables) {
      it(`cannot insert into ${table}`, async () => {
        const { error } = await anon()
          .from(table)
          .insert(insertRows[table] as never);
        expect(error).not.toBeNull();
        expect(error?.code).toBe('42501');
      });

      it(`cannot update ${table}`, async () => {
        const { error } = await anon()
          .from(table)
          .update(updatePatch[table] as never)
          .not('id', 'is', null);
        expect(error?.code).toBe('42501');
      });

      it(`cannot delete from ${table}`, async () => {
        const { error } = await anon().from(table).delete().not('id', 'is', null);
        expect(error?.code).toBe('42501');
      });
    }

    it('cannot call the publish or role helper functions', async () => {
      const publish = await anon().rpc('publish_content_section', {
        p_page: 'home',
        p_section: 'hero',
        p_locale: 'en',
      });
      expect(publish.error).not.toBeNull();
      const staff = await anon().rpc('is_staff');
      expect(staff.error).not.toBeNull();
    });

    it('cannot upload to or list the media bucket', async () => {
      const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const upload = await anon()
        .storage.from('media')
        .upload(`${FIXTURE}-${Date.now()}.png`, bytes, { contentType: 'image/png' });
      expect(upload.error).not.toBeNull();
      const list = await anon().storage.from('media').list();
      expect(list.data ?? []).toEqual([]);
    });
  });

  describe('public content is readable', () => {
    it('reads published content sections, and only published ones', async () => {
      const { data, error } = await anon().from('content_sections').select('status');
      expect(error).toBeNull();
      expect(data?.length).toBeGreaterThan(0);
      expect(data?.every((row) => row.status === 'published')).toBe(true);
    });

    it('reads published FAQs only', async () => {
      const { data, error } = await anon().from('faqs').select('is_published');
      expect(error).toBeNull();
      expect(data?.length).toBeGreaterThan(0);
      expect(data?.every((row) => row.is_published)).toBe(true);
    });

    it('reads only the current legal documents', async () => {
      const { data, error } = await anon().from('legal_documents').select('doc_key, is_current');
      expect(error).toBeNull();
      expect(data?.length).toBe(10);
      expect(data?.every((row) => row.is_current)).toBe(true);
    });

    it('reads seo_pages and site_settings', async () => {
      const seo = await anon().from('seo_pages').select('route_key');
      expect(seo.error).toBeNull();
      expect(seo.data?.length).toBeGreaterThan(0);
      const settings = await anon().from('site_settings').select('data').eq('id', 1).single();
      expect(settings.error).toBeNull();
      expect(settings.data?.data).toMatchObject({
        legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
      });
    });

    it('does not expose private recipients through site_settings', async () => {
      const { data } = await anon().from('site_settings').select('data').eq('id', 1).single();
      expect(JSON.stringify(data?.data ?? {})).not.toContain('leadRecipients');
    });
  });
});

describe.skipIf(!hasSecret)('drafts are hidden from anon (temporary fixtures)', () => {
  beforeAll(async () => {
    const db = service();
    const results = await Promise.all([
      db.from('content_sections').upsert(
        {
          page: FIXTURE,
          section: 'hero',
          locale: 'en',
          status: 'draft',
          data: { title: 'draft' },
        },
        { onConflict: 'page,section,locale,status' },
      ),
      db.from('faqs').upsert(
        {
          translation_key: FIXTURE,
          locale: 'en',
          question: 'Q',
          answer_md: 'A',
          is_published: false,
        },
        { onConflict: 'translation_key,locale' },
      ),
      db.from('landing_pages').upsert(
        {
          translation_key: FIXTURE,
          locale: 'en',
          slug: FIXTURE,
          internal_name: 'test',
          is_published: false,
        },
        { onConflict: 'locale,slug' },
      ),
      db.from('legal_documents').upsert(
        {
          doc_key: 'terms',
          locale: 'en',
          version: '0.0-test',
          effective_date: '2020-01-01',
          body_md: 'old',
          is_current: false,
        },
        { onConflict: 'doc_key,locale,version' },
      ),
      db.from('posts').upsert(
        {
          translation_key: FIXTURE,
          locale: 'en',
          slug: FIXTURE,
          title: 'Scheduled',
          status: 'scheduled',
          published_at: '2099-01-01T00:00:00Z',
        },
        { onConflict: 'locale,slug' },
      ),
    ]);
    for (const result of results) expect(result.error).toBeNull();
  });

  afterAll(async () => {
    const db = service();
    await Promise.all([
      db.from('content_sections').delete().eq('page', FIXTURE),
      db.from('faqs').delete().eq('translation_key', FIXTURE),
      db.from('landing_pages').delete().eq('slug', FIXTURE),
      db.from('legal_documents').delete().eq('version', '0.0-test'),
      db.from('posts').delete().eq('slug', FIXTURE),
    ]);
  });

  it('cannot read a draft content section', async () => {
    const { data, error } = await anon().from('content_sections').select('id').eq('page', FIXTURE);
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it('cannot read an unpublished FAQ', async () => {
    const { data } = await anon().from('faqs').select('id').eq('translation_key', FIXTURE);
    expect(data).toEqual([]);
  });

  it('cannot read an unpublished landing page', async () => {
    const { data } = await anon().from('landing_pages').select('id').eq('slug', FIXTURE);
    expect(data).toEqual([]);
  });

  it('cannot read a non-current legal version', async () => {
    const { data } = await anon().from('legal_documents').select('id').eq('version', '0.0-test');
    expect(data).toEqual([]);
  });

  it('cannot read draft or scheduled posts (the seeded articles are drafts)', async () => {
    const all = await service().from('posts').select('id');
    expect(all.data?.length).toBeGreaterThan(0);
    const { data, error } = await anon().from('posts').select('id');
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });
});
