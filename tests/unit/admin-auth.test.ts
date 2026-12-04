import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({ createSupabaseServerClient: async () => null }));

const { evaluateStaff, StaffAuthError } = await import('@/lib/auth/roles');
const { resolveStaff } = await import('@/lib/auth/staff');
const { decideAdminRedirect } = await import('@/lib/auth/admin-routing');
const { newPasswordSchema, safeAdminNext } = await import('@/lib/auth/password');
type StaffLookupClient = import('@/lib/auth/staff').StaffLookupClient;
type StaffProfileRow = import('@/lib/auth/roles').StaffProfileRow;

const USER = '11111111-1111-4111-8111-111111111111';

function profile(overrides: Partial<StaffProfileRow> = {}): StaffProfileRow {
  return { id: USER, email: 'staff@example.test', full_name: 'Staff', role: 'editor', is_active: true, ...overrides };
}

function fakeClient(claims: Record<string, unknown> | null, row: StaffProfileRow | null): StaffLookupClient {
  return {
    auth: { getClaims: async () => ({ data: claims ? { claims } : null, error: null }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }) }),
  };
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'ok';
  } catch (error) {
    if (error instanceof StaffAuthError) return error.code;
    throw error;
  }
}

describe('requireStaff core (resolveStaff)', () => {
  it('rejects a request without a session', async () => {
    expect(await codeOf(resolveStaff(fakeClient(null, null), { aal: 'aal2' }))).toBe('unauthenticated');
  });

  it('rejects claims without a subject', async () => {
    expect(await codeOf(resolveStaff(fakeClient({ aal: 'aal2' }, profile()), { aal: 'aal2' }))).toBe('unauthenticated');
  });

  it('requires MFA (aal2) when asked', async () => {
    const client = fakeClient({ sub: USER, aal: 'aal1' }, profile());
    expect(await codeOf(resolveStaff(client, { aal: 'aal2' }))).toBe('mfa_required');
    expect(await codeOf(resolveStaff(client, { aal: 'aal1' }))).toBe('ok');
  });

  it('locks out inactive staff even with aal2', async () => {
    expect(await codeOf(resolveStaff(fakeClient({ sub: USER, aal: 'aal2' }, profile({ is_active: false })), { aal: 'aal2' }))).toBe('inactive');
  });

  it('rejects users without a profile', async () => {
    expect(await codeOf(resolveStaff(fakeClient({ sub: USER, aal: 'aal2' }, null), { aal: 'aal2' }))).toBe('forbidden');
  });

  it('lets editors into editor modules but not admin ones', async () => {
    const client = fakeClient({ sub: USER, aal: 'aal2' }, profile({ role: 'editor' }));
    expect(await codeOf(resolveStaff(client, { aal: 'aal2' }))).toBe('ok');
    expect(await codeOf(resolveStaff(client, { aal: 'aal2', role: 'admin' }))).toBe('forbidden');
  });

  it('lets admins into admin modules', async () => {
    const identity = await resolveStaff(fakeClient({ sub: USER, aal: 'aal2' }, profile({ role: 'admin' })), { aal: 'aal2', role: 'admin' });
    expect(identity).toMatchObject({ userId: USER, role: 'admin', aal: 'aal2' });
  });

  it('rejects unknown roles and mismatched profile ids', () => {
    const claims = { sub: USER, aal: 'aal2' };
    expect(evaluateStaff(claims, { ...profile(), role: 'owner' }, {})).toMatchObject({ ok: false, code: 'forbidden' });
    expect(evaluateStaff(claims, profile({ id: '22222222-2222-4222-8222-222222222222' }), {})).toMatchObject({ ok: false, code: 'forbidden' });
  });
});

describe('admin proxy decision', () => {
  it('lets public auth pages through', () => {
    expect(decideAdminRedirect('/admin/login', { userId: null, aal: null })).toBeNull();
    expect(decideAdminRedirect('/admin/auth/confirm', { userId: null, aal: null })).toBeNull();
  });
  it('sends anonymous visitors to the login with a return path', () => {
    expect(decideAdminRedirect('/admin', { userId: null, aal: null })).toBe('/admin/login');
    expect(decideAdminRedirect('/admin/leads', { userId: null, aal: null })).toBe('/admin/login?next=%2Fadmin%2Fleads');
  });
  it('confines aal1 sessions to the MFA and password screens', () => {
    const aal1 = { userId: USER, aal: 'aal1' };
    expect(decideAdminRedirect('/admin/mfa', aal1)).toBeNull();
    expect(decideAdminRedirect('/admin/password', aal1)).toBeNull();
    expect(decideAdminRedirect('/admin/leads', aal1)).toBe('/admin/mfa');
    expect(decideAdminRedirect('/admin', aal1)).toBe('/admin/mfa');
    expect(decideAdminRedirect('/admin/login-evil', aal1)).toBe('/admin/mfa');
  });
  it('lets aal2 sessions through', () => {
    expect(decideAdminRedirect('/admin/sistema', { userId: USER, aal: 'aal2' })).toBeNull();
  });
});

describe('password policy and redirects', () => {
  it('requires at least 12 characters and a matching confirmation', () => {
    expect(newPasswordSchema.safeParse({ password: 'short-pass1', confirm: 'short-pass1' }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: 'long-enough-pass', confirm: 'long-enough-pasz' }).success).toBe(false);
    expect(newPasswordSchema.safeParse({ password: 'long-enough-pass', confirm: 'long-enough-pass' }).success).toBe(true);
  });
  it('only accepts same-site admin paths after login', () => {
    expect(safeAdminNext('/admin/leads?status=new')).toBe('/admin/leads?status=new');
    expect(safeAdminNext('https://evil.example/admin')).toBe('/admin');
    expect(safeAdminNext('//evil.example')).toBe('/admin');
    expect(safeAdminNext('/admin//evil.example')).toBe('/admin');
    expect(safeAdminNext('/es')).toBe('/admin');
  });
});
