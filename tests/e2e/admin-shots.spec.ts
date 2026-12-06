import { expect, test } from '@playwright/test';
import { createStaff, createTestLead, db, deleteAllTestStaff, deleteStaff, hasSupabase, passwordStep, signIn, type TestStaff } from './admin-helpers';

/**
 * Review screenshots of the admin panel (not an assertion suite).
 * Run: ADMIN_SHOTS=1 PORT=3600 npx playwright test tests/e2e/admin-shots.spec.ts
 * Output: test-results/shots-admin/<name>-<width>.png
 */
test.describe.configure({ mode: 'serial', timeout: 180_000 });
test.skip(!hasSupabase || !process.env.ADMIN_SHOTS, 'set ADMIN_SHOTS=1 to capture admin screenshots');

const widths = [1440, 1024, 768, 390] as const;
let admin: TestStaff;
let enrollee: TestStaff;
const leads: string[] = [];

test.beforeAll(async () => {
  [admin, enrollee] = await Promise.all([createStaff('admin', { enrollTotp: true }), createStaff('editor')]);
  for (let i = 0; i < 3; i += 1) leads.push((await createTestLead()).id);
  await db().from('leads').update({ status: 'contacted', utm_source: 'google' }).eq('id', leads[1]!);
});

test.afterAll(async () => {
  if (leads.length) await db().from('leads').delete().in('id', leads);
  await Promise.all([deleteStaff(admin), deleteStaff(enrollee)]);
  await deleteAllTestStaff();
});

const shot = (name: string, width: number) => ({ path: `test-results/shots-admin/${name}-${width}.png`, fullPage: true });

test('auth screens', async ({ page }) => {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/admin/login');
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
    await page.screenshot(shot('login', width));
  }
  await passwordStep(page, enrollee);
  await page.getByRole('button', { name: 'Configurar autenticador' }).click();
  await expect(page.getByTestId('totp-secret')).toBeVisible();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot(shot('mfa-enroll', width));
  }
});

test('panel screens', async ({ page }) => {
  await signIn(page, admin);
  const pages: [string, string][] = [
    ['dashboard', '/admin'],
    ['leads', '/admin/leads'],
    ['lead-detail', `/admin/leads/${leads[0]}`],
    ['content-editor', '/admin/contenido/home'],
    ['settings', '/admin/configuracion'],
    ['tracking', '/admin/medicion'],
    ['system', '/admin/sistema'],
    ['users', '/admin/usuarios'],
    ['media', '/admin/medios'],
  ];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const [name, path] of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.screenshot(shot(name, width));
    }
  }
  // The drawer that holds the sidebar below lg.
  for (const width of [390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/admin/leads');
    await page.getByRole('button', { name: 'Menú', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Menú' })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/shots-admin/menu-open-${width}.png` });
  }
});
