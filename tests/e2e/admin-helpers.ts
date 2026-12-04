import { createHmac, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { expect, type Page, type Request } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Helpers for the admin e2e suite. Test users and leads use @e2e.walleflow.test addresses
 * and are created/removed with the secret key. Values from .env.local are never printed.
 */
if (!process.env.SUPABASE_SECRET_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');

export const TEST_DOMAIN = 'e2e.walleflow.test';
/** Leads use their own subdomain so the contact suite's teardown (`%@e2e.walleflow.test`) never removes them mid-run. */
export const LEAD_DOMAIN = 'admin.e2e.walleflow.test';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const secretKey = process.env.SUPABASE_SECRET_KEY ?? '';
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
export const hasSupabase = Boolean(url && secretKey && publishableKey);

let adminDb: SupabaseClient | null = null;
export function db(): SupabaseClient {
  adminDb ??= createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return adminDb;
}

// --- TOTP (RFC 6238, SHA-1, 30 s, 6 digits) -------------------------------------------

function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const char of input.replace(/=+$/, '').toUpperCase().replace(/\s/g, '')) {
    const value = alphabet.indexOf(char);
    if (value < 0) throw new Error('invalid base32');
    bits += value.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

export function totp(secret: string, step = Math.floor(Date.now() / 30_000)): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hmac = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, '0');
}

const lastStep = new Map<string, number>();
/** A code from a time step not used before for this secret (waits for the next step if needed). */
export async function freshCode(secret: string): Promise<string> {
  let step = Math.floor(Date.now() / 30_000);
  // Avoid the last seconds of a step and any step already consumed.
  while (step <= (lastStep.get(secret) ?? -1) || Date.now() % 30_000 > 27_000) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    step = Math.floor(Date.now() / 30_000);
  }
  lastStep.set(secret, step);
  return totp(secret, step);
}

// --- Staff users -----------------------------------------------------------------------

export interface TestStaff {
  id: string;
  email: string;
  password: string;
  role: 'admin' | 'editor';
  secret: string | null;
}

export async function createStaff(role: 'admin' | 'editor', options: { enrollTotp?: boolean } = {}): Promise<TestStaff> {
  const email = `admin-${role}-${randomBytes(4).toString('hex')}@${TEST_DOMAIN}`;
  const password = `${randomBytes(18).toString('base64url')}-Aa1`;
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser failed: ${error?.code ?? 'unknown'}`);
  const id = data.user.id;
  const { error: profileError } = await db().from('profiles').upsert({ id, email, full_name: `E2E ${role}`, role, is_active: true });
  if (profileError) throw new Error(`profile upsert failed: ${profileError.code}`);

  let secret: string | null = null;
  if (options.enrollTotp) {
    const client = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const signIn = await client.auth.signInWithPassword({ email, password });
    if (signIn.error) throw new Error(`signIn failed: ${signIn.error.code ?? 'unknown'}`);
    const enroll = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'e2e' });
    if (enroll.error || enroll.data.type !== 'totp') throw new Error(`enroll failed: ${enroll.error?.code ?? 'unknown'}`);
    secret = enroll.data.totp.secret;
    const verify = await client.auth.mfa.challengeAndVerify({ factorId: enroll.data.id, code: await freshCode(secret) });
    if (verify.error) throw new Error(`verify failed: ${verify.error.code ?? 'unknown'}`);
    await client.auth.signOut({ scope: 'local' });
  }
  return { id, email, password, role, secret };
}

export async function deleteStaff(staff: TestStaff | undefined): Promise<void> {
  if (!staff) return;
  await db().auth.admin.deleteUser(staff.id);
}

/** Safety net: removes every staff user created by this suite (admin-*@e2e.walleflow.test). */
export async function deleteAllTestStaff(): Promise<void> {
  const { data } = await db().auth.admin.listUsers({ page: 1, perPage: 200 });
  const stale = (data?.users ?? []).filter((u) => u.email?.startsWith('admin-') && u.email.endsWith(`@${TEST_DOMAIN}`));
  await Promise.all(stale.map((u) => db().auth.admin.deleteUser(u.id)));
}

// --- UI flows --------------------------------------------------------------------------

export async function passwordStep(page: Page, staff: TestStaff): Promise<void> {
  await page.goto('/admin/login');
  await page.getByLabel('Correo').fill(staff.email);
  await page.getByLabel('Contraseña').fill(staff.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/admin\/mfa/);
}

export async function signIn(page: Page, staff: TestStaff): Promise<void> {
  if (!staff.secret) throw new Error('staff has no TOTP factor');
  await passwordStep(page, staff);
  await page.getByLabel('Código de verificación').fill(await freshCode(staff.secret));
  await page.getByRole('button', { name: 'Verificar' }).click();
  await page.waitForURL((u) => u.pathname === '/admin');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hola');
}

// --- Server Action capture / replay ----------------------------------------------------

export interface CapturedAction {
  actionId: string;
  routerStateTree: string | undefined;
  body: string;
}

/** Records the next Server Action POST the page sends (id + serialized arguments). */
export function captureAction(page: Page): Promise<CapturedAction> {
  return new Promise((resolve) => {
    const listener = (request: Request) => {
      const headers = request.headers();
      const actionId = headers['next-action'];
      if (request.method() !== 'POST' || !actionId) return;
      page.off('request', listener);
      resolve({ actionId, routerStateTree: headers['next-router-state-tree'], body: request.postData() ?? '' });
    };
    page.on('request', listener);
  });
}

export function actionHeaders(action: CapturedAction): Record<string, string> {
  return {
    'next-action': action.actionId,
    accept: 'text/x-component',
    'content-type': 'text/plain;charset=UTF-8',
    ...(action.routerStateTree ? { 'next-router-state-tree': action.routerStateTree } : {}),
  };
}

// --- Leads -----------------------------------------------------------------------------

export async function createTestLead(): Promise<{ id: string; email: string }> {
  const email = `lead-${randomBytes(4).toString('hex')}@${LEAD_DOMAIN}`;
  const { data, error } = await db()
    .from('leads')
    .insert({
      name: 'E2E Lead',
      email,
      company: '=E2E Company',
      business_type: 'rentals',
      monthly_volume: '10k_50k',
      message: 'Created by the admin e2e suite.',
      locale: 'es',
      utm_source: 'e2e',
      consent_privacy: true,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error(`lead insert failed: ${error?.code ?? 'unknown'}`);
  return { id: data.id as string, email };
}
