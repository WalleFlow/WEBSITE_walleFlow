import { randomBytes } from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import {
  actionHeaders,
  captureAction,
  createStaff,
  createTestLead,
  db,
  deleteAllTestStaff,
  deleteStaff,
  freshCode,
  hasSupabase,
  passwordStep,
  signIn,
  type CapturedAction,
  type TestStaff,
} from './admin-helpers';

/**
 * Admin panel (phase 6): auth + MFA, guards (proxy, layout, actions, route handlers),
 * roles, content draft → preview → publish, leads and CSV export.
 * Runs serially: the tests share two staff users and reuse captured Server Actions.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 });
test.skip(!hasSupabase, 'Supabase env vars are not set');

let admin: TestStaff;
let editor: TestStaff;
let enrollee: TestStaff | undefined;
let lead: { id: string; email: string } | undefined;
let adminCtx: BrowserContext;
let adminPage: Page;
let editorCtx: BrowserContext;
let editorPage: Page;
let updateLeadAction: CapturedAction | undefined;
let revalidateAction: CapturedAction | undefined;

const HOME_HERO = { page: 'home', section: 'hero', locale: 'en' } as const;
let originalHero: Record<string, unknown> | null = null;

test.beforeAll(async ({ browser }) => {
  [admin, editor] = await Promise.all([createStaff('admin', { enrollTotp: true }), createStaff('editor', { enrollTotp: true })]);
  lead = await createTestLead();
  const { data } = await db().from('content_sections').select('data').match({ ...HOME_HERO, status: 'published' }).maybeSingle();
  originalHero = (data?.data as Record<string, unknown> | undefined) ?? null;
  adminCtx = await browser.newContext();
  adminPage = await adminCtx.newPage();
  editorCtx = await browser.newContext();
  editorPage = await editorCtx.newPage();
});

test.afterAll(async () => {
  // Cleanup must run even if closing a context fails (e.g. trace artefact errors).
  await adminCtx?.close().catch(() => undefined);
  await editorCtx?.close().catch(() => undefined);
  // Restore the Home hero exactly as it was (the UI test also restores it when it passes).
  if (originalHero) {
    await db().from('content_sections').update({ data: originalHero }).match({ ...HOME_HERO, status: 'published' });
  }
  await db().from('content_sections').delete().match({ page: 'home', section: 'hero', status: 'draft' });
  if (lead) await db().from('leads').delete().eq('id', lead.id);
  await Promise.all([deleteStaff(admin), deleteStaff(editor), deleteStaff(enrollee)]);
  await deleteAllTestStaff();
});

test('login → forced TOTP enrolment → challenge → dashboard', async ({ page }) => {
  enrollee = await createStaff('editor');
  await passwordStep(page, enrollee);
  await expect(page.getByRole('heading', { name: 'Activa la verificación en dos pasos' })).toBeVisible();
  // Protected routes stay closed until MFA is done.
  await page.goto('/admin/leads');
  await expect(page).toHaveURL(/\/admin\/mfa/);

  await page.getByRole('button', { name: 'Configurar autenticador' }).click();
  const secret = (await page.getByTestId('totp-secret').innerText()).replace(/\s/g, '');
  expect(secret).toMatch(/^[A-Z2-7]{16,}$/);
  await expect(page.getByRole('img', { name: 'Código QR para la app de autenticación' })).toBeVisible();
  await page.getByLabel('Código de verificación').fill(await freshCode(secret));
  await page.getByRole('button', { name: 'Verificar' }).click();
  await page.waitForURL((u) => u.pathname === '/admin');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hola');

  // Sign out, then the second login asks for the challenge (not a new enrolment).
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await page.waitForURL(/\/admin\/login/);
  enrollee.secret = secret;
  await passwordStep(page, enrollee);
  await expect(page.getByRole('heading', { name: 'Verificación en dos pasos' })).toBeVisible();
  await page.getByLabel('Código de verificación').fill('000000');
  await page.getByRole('button', { name: 'Verificar' }).click();
  await expect(page.getByText('El código no es correcto o ya venció.')).toBeVisible();
  await page.getByLabel('Código de verificación').fill(await freshCode(secret));
  await page.getByRole('button', { name: 'Verificar' }).click();
  await page.waitForURL((u) => u.pathname === '/admin');
});

test('anonymous visitors are sent to the login and the CSV route refuses them', async ({ page, playwright }) => {
  await page.goto('/admin/leads');
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin%2Fleads/);
  const anon = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL });
  const csv = await anon.get('/api/admin/leads/export');
  expect(csv.status()).toBe(401);
  const preview = await anon.get('/api/admin/preview?page=home&locale=en', { maxRedirects: 0 });
  expect(preview.status()).toBe(401);
  await anon.dispose();
});

test('leads: change status, add a note (admin), CSV export', async () => {
  await signIn(adminPage, admin);
  await signIn(editorPage, editor);
  await adminPage.goto(`/admin/leads/${lead!.id}`);
  await expect(adminPage.getByRole('heading', { level: 1 })).toContainText('E2E Lead');

  await adminPage.getByLabel('Estado', { exact: true }).selectOption('contacted');
  const captured = captureAction(adminPage);
  await adminPage.getByRole('button', { name: 'Guardar estado' }).click();
  updateLeadAction = await captured;
  await expect(adminPage.getByRole('status').or(adminPage.getByRole('alert')).first()).toBeVisible();
  await expect.poll(async () => (await db().from('leads').select('status').eq('id', lead!.id).single()).data?.status).toBe('contacted');

  const note = `Nota e2e ${randomBytes(3).toString('hex')}`;
  await adminPage.getByLabel('Nueva nota').fill(note);
  await adminPage.getByRole('button', { name: 'Añadir nota' }).click();
  await expect(adminPage.getByText(note)).toBeVisible();
  await expect
    .poll(async () => (await db().from('lead_notes').select('body, author').eq('lead_id', lead!.id)).data, { timeout: 15_000 })
    .toEqual([{ body: note, author: admin.id }]);

  // CSV export (editor role is enough), filtered to the test lead; formula cells neutralised.
  const csv = await editorCtx.request.get(`/api/admin/leads/export?q=${encodeURIComponent(lead!.email)}`);
  expect(csv.status()).toBe(200);
  expect(csv.headers()['content-type']).toContain('text/csv');
  expect(csv.headers()['content-disposition']).toContain('attachment');
  const text = await csv.text();
  expect(text).toContain(lead!.email);
  expect(text).toContain(`"'=E2E Company"`);
  expect(text).toContain('Alquileres');
  expect(text.split('\r\n').filter(Boolean)).toHaveLength(2);
});

test('below lg the sidebar is a drawer: content first, Menú opens it, it closes on Escape, link and backdrop', async () => {
  const page = adminPage;
  const sections = page.getByRole('navigation', { name: 'Secciones del panel' });
  const menu = page.getByRole('button', { name: 'Menú', exact: true });
  const drawer = page.getByRole('dialog', { name: 'Menú' });
  const initialViewport = page.viewportSize() ?? { width: 1280, height: 720 };
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin/leads');
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect(sections).toBeHidden();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');

    // Keyboard: open, Escape closes and focus returns to the button.
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(drawer).toBeVisible();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer.getByRole('link', { name: 'Leads' })).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menu).toBeFocused();

    // Following a link navigates and closes the drawer.
    await menu.click();
    await drawer.getByRole('link', { name: 'Contenido' }).click();
    await page.waitForURL((u) => u.pathname === '/admin/contenido');
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();

    // Inside a module with sub-pages its list is open, and the sub-page in view is marked.
    await menu.click();
    const subsections = drawer.getByRole('button', { name: 'Subsecciones de Contenido' });
    await expect(subsections).toHaveAttribute('aria-expanded', 'true');
    await drawer.getByRole('link', { name: 'Cómo funciona' }).click();
    await page.waitForURL((u) => u.pathname === '/admin/contenido/how-it-works');
    await expect(drawer).toBeHidden();
    await menu.click();
    await expect(drawer.getByRole('link', { name: 'Cómo funciona' })).toHaveAttribute('aria-current', 'page');
    await subsections.click();
    await expect(subsections).toHaveAttribute('aria-expanded', 'false');
    await expect(drawer.getByRole('link', { name: 'Cómo funciona' })).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    // A long editor page gets the sticky "Ir a la sección" bar.
    await expect(page.getByRole('navigation', { name: 'Ir a la sección' })).toBeVisible();

    // A click on the backdrop (right of the 300px panel) closes it.
    await menu.click();
    await expect(drawer).toBeVisible();
    await page.mouse.click(370, 420);
    await expect(drawer).toBeHidden();

    // From lg the sidebar is back and the menu button is gone.
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(sections).toBeVisible();
    await expect(menu).toBeHidden();
  } finally {
    await page.setViewportSize(initialViewport);
  }
});

test('direct Server Action calls without a valid session do nothing', async ({ playwright, browser }) => {
  expect(updateLeadAction).toBeDefined();
  const action = updateLeadAction!;
  const spam = action.body.replace('"contacted"', '"spam"');
  expect(spam).not.toBe(action.body);
  const baseURL = test.info().project.use.baseURL;

  const leadPath = `/admin/leads/${lead!.id}`;

  // 1) No cookies at all: the proxy answers before the action runs. Posting the action to
  //    a public page (outside the proxy's guard) does not resolve it either.
  const anon = await playwright.request.newContext({ baseURL });
  const anonRes = await anon.post(leadPath, { headers: actionHeaders(action), data: spam, maxRedirects: 0 });
  expect(anonRes.status()).toBe(307);
  expect(anonRes.headers()['location']).toContain('/admin/login');
  const stray = await anon.post('/admin/login', { headers: actionHeaders(action), data: spam, maxRedirects: 0 });
  expect(await stray.text()).not.toContain('"ok":true');
  await anon.dispose();

  // 2) A session that only passed the password step (aal1).
  const aal1Ctx = await browser.newContext();
  const aal1Page = await aal1Ctx.newPage();
  await passwordStep(aal1Page, editor);
  await aal1Page.goto('/admin/leads');
  await expect(aal1Page).toHaveURL(/\/admin\/mfa/);
  await aal1Page.goto('/admin/sistema');
  await expect(aal1Page).toHaveURL(/\/admin\/mfa/);
  const aal1Res = await aal1Ctx.request.post(leadPath, { headers: actionHeaders(action), data: spam, maxRedirects: 0 });
  expect(aal1Res.status()).toBe(307);
  expect(aal1Res.headers()['location']).toContain('/admin/mfa');
  const aal1Csv = await aal1Ctx.request.get('/api/admin/leads/export');
  expect(aal1Csv.status()).toBe(403);
  await aal1Ctx.close();

  const { data } = await db().from('leads').select('status').eq('id', lead!.id).single();
  expect(data?.status).toBe('contacted');
});

test('editors cannot open admin-only modules or call their actions', async () => {
  // Admin runs "Revalidar todo" once to record the action.
  await adminPage.goto('/admin/sistema');
  await expect(adminPage.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(adminPage.getByText(/configurado|pendiente/i).first()).toBeVisible();
  await adminPage.getByRole('button', { name: 'Revalidar todo el sitio' }).click();
  const captured = captureAction(adminPage);
  await adminPage.getByRole('dialog').getByRole('button', { name: 'Revalidar todo el sitio' }).click();
  revalidateAction = await captured;
  await expect(adminPage.getByText('Listo: el sitio se regenerará en las próximas visitas.')).toBeVisible();

  for (const path of ['/admin/usuarios', '/admin/configuracion', '/admin/medicion', '/admin/legales', '/admin/auditoria', '/admin/sistema']) {
    await editorPage.goto(path);
    await expect(editorPage).toHaveURL(/\/admin\?acceso=denegado/);
  }
  await expect(editorPage.getByText('Ese módulo es solo para administradores.')).toBeVisible();
  await expect(editorPage.getByRole('link', { name: 'Usuarios' })).toHaveCount(0);

  // The editor's aal2 session passes the proxy, so this reaches the action itself:
  // its requireStaff({ role: 'admin' }) is what refuses it.
  const res = await editorCtx.request.post('/admin/sistema', { headers: actionHeaders(revalidateAction), data: revalidateAction.body, maxRedirects: 0 });
  const body = await res.text();
  expect(body).toContain('forbidden');
  expect(body).not.toContain('"ok":true');

  // The same editor may use editor modules.
  await editorPage.goto('/admin/leads');
  await expect(editorPage).toHaveURL(/\/admin\/leads$/);
});

test('content: Home hero draft → preview → publish → public page → restore', async ({ browser }) => {
  test.skip(!originalHero, 'home.hero (en) has no published row');
  const original = String(originalHero!.title);
  const marker = `E2E ${randomBytes(3).toString('hex')}`;
  const edited = `${original.slice(0, 180)} ${marker}`;
  const field = editorPage.locator('#home-hero-en-title');

  await editorPage.goto('/admin/contenido/home');
  await field.fill(edited);
  await editorPage.locator('[data-section="hero"]').getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(editorPage.getByText('Borrador guardado.')).toBeVisible();

  // Anonymous visitors still see the published text.
  const anonCtx = await browser.newContext();
  const anonPage = await anonCtx.newPage();
  await anonPage.goto('/');
  await expect(anonPage.locator('h1')).not.toContainText(marker);

  // Preview (Draft Mode) shows the draft to the editor only.
  await editorPage.goto('/api/admin/preview?page=home&locale=en');
  await expect(editorPage).toHaveURL(/localhost:\d+\/$/);
  await expect(editorPage.locator('h1')).toContainText(marker);
  await editorPage.request.post('/api/admin/preview/exit', { maxRedirects: 0 });

  // Publish → the public page shows it.
  await editorPage.goto('/admin/contenido/home');
  await expect(field).toHaveValue(edited);
  await editorPage.locator('[data-section="hero"]').getByRole('button', { name: 'Publicar' }).click();
  await expect(editorPage.getByText('Publicado. El sitio se actualizó.')).toBeVisible();
  await expect
    .poll(
      async () => {
        await anonPage.goto('/');
        return anonPage.locator('h1').innerText();
      },
      { timeout: 30_000 },
    )
    .toContain(marker);

  // Restore through the panel.
  await editorPage.goto('/admin/contenido/home');
  await field.fill(original);
  await editorPage.locator('[data-section="hero"]').getByRole('button', { name: 'Publicar' }).click();
  await expect(editorPage.getByText('Publicado. El sitio se actualizó.')).toBeVisible();
  await expect
    .poll(
      async () => {
        await anonPage.goto('/');
        return anonPage.locator('h1').innerText();
      },
      { timeout: 30_000 },
    )
    .not.toContain(marker);
  await anonCtx.close();
  const { data } = await db().from('content_sections').select('data').match({ ...HOME_HERO, status: 'published' }).single();
  expect(data?.data).toEqual(originalHero);
});

test('sign out everywhere ends the session', async () => {
  await editorPage.goto('/admin');
  await editorPage.getByRole('button', { name: 'Cerrar sesión en todos los dispositivos' }).click();
  await editorPage.waitForURL(/\/admin\/login/);
  await editorPage.goto('/admin/leads');
  await expect(editorPage).toHaveURL(/\/admin\/login/);
});

test('a deactivated account is signed out by a same-origin POST; a crafted link cannot sign anyone out (SA-012)', async ({ browser }) => {
  // A valid session ignores ?reason=… (no state change on GET).
  await adminPage.goto('/admin/login?reason=inactive');
  await expect(adminPage).toHaveURL((url) => url.pathname === '/admin');
  expect((await adminPage.request.get('/admin/auth/signout?reason=inactive', { maxRedirects: 0 })).status()).toBe(405);
  await adminPage.goto('/admin/leads');
  await expect(adminPage).toHaveURL(/\/admin\/leads/);

  const victim = await createStaff('editor', { enrollTotp: true });
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    await signIn(page, victim);
    await db().from('profiles').update({ is_active: false }).eq('id', victim.id);
    await page.goto('/admin/leads');
    // Guard → /admin/login?reason=inactive → auto-submitted POST → /admin/login?error=inactive.
    await page.waitForURL(/\/admin\/login\?error=inactive/);
    await expect(page.getByText('Tu cuenta está desactivada. Habla con un administrador.')).toBeVisible();
    // The session really ended: reactivating the profile does not bring it back.
    await db().from('profiles').update({ is_active: true }).eq('id', victim.id);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin\/login/);
    await expect(page.getByLabel('Correo')).toBeVisible();
  } finally {
    await ctx.close().catch(() => undefined);
    await deleteStaff(victim);
  }
});
