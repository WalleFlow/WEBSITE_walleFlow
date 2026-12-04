/**
 * RLS integration tests against the real Supabase project (`npm run test:db`).
 * Every assertion uses the PUBLISHABLE key (role `anon`). The secret key, when
 * present, is only used to create and remove temporary draft fixtures so that
 * "anon cannot read drafts" is proven with real rows, and to create a temporary editor
 * (password + TOTP, aal2) whose OWN JWT then attacks leads and notes through PostgREST
 * (SA-006/SA-007); the user and its lead are removed afterwards. Values are never printed.
 * Without the env vars the whole suite is skipped.
 */
import { createHmac, randomBytes } from 'node:crypto';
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

// ---------------------------------------------------------------------------
// Staff at aal2 (SA-006, SA-007): a real editor session (password + TOTP) calls
// PostgREST directly with its own JWT, bypassing the app.
// ---------------------------------------------------------------------------

function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of input.replace(/=+$/, '').toUpperCase()) {
    const value = alphabet.indexOf(char);
    if (value < 0) throw new Error('invalid base32');
    bits += value.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function totp(secret: string): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hmac = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  return ((hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
}

describe.skipIf(!hasSecret)('staff at aal2 cannot rewrite leads or notes (SA-006, SA-007)', () => {
  const STAFF_DOMAIN = 'e2e.walleflow.test';
  let editor: SupabaseClient<Database>;
  let editorId = '';
  let leadId = '';
  let ownNoteId = '';
  let otherNoteId = '';

  beforeAll(async () => {
    const db = service();
    const email = `rls-editor-${randomBytes(4).toString('hex')}@${STAFF_DOMAIN}`;
    const password = `${randomBytes(18).toString('base64url')}-Aa1`;
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error || !created.data.user) throw new Error('createUser failed');
    editorId = created.data.user.id;
    const profile = await db
      .from('profiles')
      .upsert({ id: editorId, email, full_name: 'RLS editor', role: 'editor', is_active: true });
    expect(profile.error).toBeNull();

    editor = anon();
    const signIn = await editor.auth.signInWithPassword({ email, password });
    expect(signIn.error).toBeNull();
    const enroll = await editor.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'rls' });
    if (enroll.error || enroll.data.type !== 'totp') throw new Error('enroll failed');
    const verify = await editor.auth.mfa.challengeAndVerify({
      factorId: enroll.data.id,
      code: totp(enroll.data.totp.secret),
    });
    expect(verify.error).toBeNull();
    const aal = await editor.auth.mfa.getAuthenticatorAssuranceLevel();
    expect(aal.data?.currentLevel).toBe('aal2');

    const lead = await db
      .from('leads')
      .insert({
        name: 'RLS Lead',
        email: `rls-lead-${randomBytes(4).toString('hex')}@${STAFF_DOMAIN}`,
        company: 'RLS',
        business_type: 'rentals',
        monthly_volume: '10k_50k',
        locale: 'en',
        consent_privacy: true,
        consent_marketing: false,
        ip_hash: 'a'.repeat(64),
      })
      .select('id')
      .single();
    if (lead.error || !lead.data) throw new Error('lead insert failed');
    leadId = lead.data.id;

    // Own note through the editor's session (allowed: append-only history).
    const own = await editor
      .from('lead_notes')
      .insert({ lead_id: leadId, body: 'own note', author: editorId })
      .select('id')
      .single();
    expect(own.error).toBeNull();
    ownNoteId = own.data?.id ?? '';
    // A note by "someone else" (no author), written with the secret key.
    const other = await db
      .from('lead_notes')
      .insert({ lead_id: leadId, body: 'other note', author: null })
      .select('id')
      .single();
    expect(other.error).toBeNull();
    otherNoteId = other.data?.id ?? '';
  });

  afterAll(async () => {
    const db = service();
    if (leadId) await db.from('leads').delete().eq('id', leadId);
    if (editorId) await db.auth.admin.deleteUser(editorId);
  });

  it.each([
    ['email', { email: 'attacker@example.com' }],
    ['consent_marketing', { consent_marketing: true }],
    ['consent_privacy', { consent_privacy: false }],
    ['consent_state', { consent_state: { marketing: true } }],
    ['ip_hash', { ip_hash: 'b'.repeat(64) }],
    ['utm_source', { utm_source: 'forged' }],
    ['created_at', { created_at: '2020-01-01T00:00:00Z' }],
  ])('cannot update %s of a lead (permission denied)', async (_column, patch) => {
    const { error } = await editor
      .from('leads')
      .update(patch as never)
      .eq('id', leadId);
    expect(error?.code).toBe('42501');
  });

  it('can still update status and assigned_to (the admin workflow)', async () => {
    const { error } = await editor
      .from('leads')
      .update({ status: 'contacted', assigned_to: editorId })
      .eq('id', leadId);
    expect(error).toBeNull();
    const { data } = await service()
      .from('leads')
      .select('status, assigned_to, email, consent_marketing, ip_hash')
      .eq('id', leadId)
      .single();
    expect(data).toMatchObject({
      status: 'contacted',
      assigned_to: editorId,
      consent_marketing: false,
      ip_hash: 'a'.repeat(64),
    });
    expect(data?.email.startsWith('rls-lead-')).toBe(true);
  });

  it('cannot edit its own note (notes are append-only)', async () => {
    const { error } = await editor.from('lead_notes').update({ body: 'rewritten' }).eq('id', ownNoteId);
    expect(error?.code).toBe('42501');
  });

  it("cannot edit another author's note nor take it over", async () => {
    const body = await editor.from('lead_notes').update({ body: 'rewritten' }).eq('id', otherNoteId);
    expect(body.error?.code).toBe('42501');
    const author = await editor.from('lead_notes').update({ author: editorId }).eq('id', otherNoteId);
    expect(author.error?.code).toBe('42501');
    const { data } = await service().from('lead_notes').select('body, author').eq('id', otherNoteId).single();
    expect(data).toEqual({ body: 'other note', author: null });
  });

  it('cannot delete notes (admin only)', async () => {
    const { count } = await editor
      .from('lead_notes')
      .delete({ count: 'exact' })
      .eq('lead_id', leadId);
    expect(count ?? 0).toBe(0);
    const { data } = await service().from('lead_notes').select('id').eq('lead_id', leadId);
    expect(data?.length).toBe(2);
  });

  it('cannot call the rate-limit function (service_role only)', async () => {
    const args = { p_keys: ['x'], p_window_seconds: [60], p_limits: [1] };
    expect((await editor.rpc('consume_rate_limit', args)).error).not.toBeNull();
    expect((await anon().rpc('consume_rate_limit', args)).error).not.toBeNull();
  });
});

describe.skipIf(!hasSecret)('atomic rate limit (SA-009)', () => {
  const key = `zz-rls-test:rate:${Date.now()}`;

  afterAll(async () => {
    await service().from('rate_limit_hits').delete().like('key', 'zz-rls-test:rate:%');
  });

  it('a concurrent burst never exceeds the limit', async () => {
    const db = service();
    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        db.rpc('consume_rate_limit', { p_keys: [key], p_window_seconds: [3600], p_limits: [5] }),
      ),
    );
    for (const result of results) expect(result.error).toBeNull();
    expect(results.filter((result) => result.data === -1)).toHaveLength(5);
    const { count } = await db
      .from('rate_limit_hits')
      .select('id', { count: 'exact', head: true })
      .eq('key', key);
    expect(count).toBe(5);
  });

  it('reports the blocking rule and records nothing when blocked', async () => {
    const db = service();
    const other = `${key}:other`;
    const blocked = await db.rpc('consume_rate_limit', {
      p_keys: [other, key],
      p_window_seconds: [3600, 3600],
      p_limits: [5, 5],
    });
    expect(blocked.data).toBe(1);
    const { count } = await db
      .from('rate_limit_hits')
      .select('id', { count: 'exact', head: true })
      .eq('key', other);
    expect(count).toBe(0);
  });
});
