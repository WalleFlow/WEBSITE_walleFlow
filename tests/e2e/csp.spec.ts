import { randomBytes } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { db } from './contact-helpers';
import {
  banner,
  consentMessages,
  hostsOf,
  HOSTS,
  interceptThirdParty,
  requireOverrides,
  setTrackingOverride,
  waitForBanner,
} from './tracking-helpers';

/*
 * Phase 9 · enforced, nonce-based CSP (docs/06, D-130). For every kind of page: the response
 * carries the enforcing header with a fresh nonce, every <script> in the server HTML carries that
 * nonce, the page hydrates and the browser reports zero CSP violations. A second block repeats a
 * subset with every fake integration accepted, to prove the vendor loaders are not blocked.
 */

const NONCE_RE = /'nonce-([A-Za-z0-9+/_-]+={0,2})'/;

/** Collects `securitypolicyviolation` events (from the first byte) and CSP console errors. */
async function watchViolations(page: Page): Promise<() => Promise<string[]>> {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    const text = message.text();
    if (/Content[- ]Security[- ]Policy/i.test(text)) consoleErrors.push(`console: ${text}`);
  });
  await page.addInitScript(() => {
    const store: string[] = [];
    (window as unknown as { __csp: string[] }).__csp = store;
    document.addEventListener('securitypolicyviolation', (event) => {
      store.push(`${event.effectiveDirective} ${event.blockedURI} @${event.sourceFile}:${event.lineNumber}`);
    });
  });
  return async () => {
    const fromPage = await page
      .evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])
      .catch(() => []);
    return [...fromPage, ...consoleErrors];
  };
}

async function hydrated(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => Object.keys(document.body).some((key) => key.startsWith('__reactFiber$'))),
    )
    .toBe(true);
}

function nonceOf(csp: string): string {
  const match = NONCE_RE.exec(csp);
  expect(match, 'nonce in script-src').not.toBeNull();
  return match?.[1] ?? '';
}

/** Header present, enforcing, nonce fresh per request, every server-rendered <script> stamped. */
async function expectHeaderAndNonces(page: Page, path: string, status = 200) {
  const first = await page.request.get(path, { maxRedirects: 0 });
  const second = await page.request.get(path, { maxRedirects: 0 });
  expect(first.status()).toBe(status);
  const h1 = first.headers();
  const h2 = second.headers();
  expect(h1['content-security-policy-report-only']).toBeUndefined();
  const csp = h1['content-security-policy'] ?? '';
  expect(csp).toContain("'strict-dynamic'");
  expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
  expect(csp).not.toContain("'unsafe-eval'");
  expect(csp).toContain("frame-ancestors 'none'");
  const nonce = nonceOf(csp);
  expect(nonceOf(h2['content-security-policy'] ?? '')).not.toBe(nonce);

  const html = await first.text();
  const tags = html.match(/<script\b[^>]*>/g) ?? [];
  expect(tags.length).toBeGreaterThan(0);
  for (const tag of tags) expect(tag, tag).toContain(`nonce="${nonce}"`);
  return { html, csp };
}

const PAGES: { name: string; path: string; jsonLd: boolean }[] = [
  { name: 'Home EN', path: '/', jsonLd: true },
  { name: 'Home ES', path: '/es', jsonLd: true },
  { name: 'How it works', path: '/how-it-works', jsonLd: true },
  { name: 'Vertical', path: '/solutions/rentals', jsonLd: true },
  { name: 'Contact', path: '/contact', jsonLd: true },
  { name: 'Legal', path: '/legal/privacy', jsonLd: true },
  { name: 'Legal ES', path: '/es/legal/privacidad', jsonLd: true },
];

test.describe('enforced CSP, no integrations', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const { name, path, jsonLd } of PAGES) {
    test(`${name} (${path}): header, nonces, hydration, zero violations`, async ({ page }) => {
      const { html } = await expectHeaderAndNonces(page, path);
      if (jsonLd) expect(html).toContain('application/ld+json');

      const violations = await watchViolations(page);
      await page.goto(path);
      await hydrated(page);
      expect(await page.locator('script[type="application/ld+json"]').count()).toBeGreaterThan(
        jsonLd ? 0 : -1,
      );

      // A client island works: the mobile menu opens and closes.
      const es = path.startsWith('/es');
      const trigger = page.getByRole('button', { name: es ? 'Abrir menú' : 'Open menu' });
      await trigger.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();

      await page.waitForTimeout(500);
      expect(await violations()).toEqual([]);
    });
  }

  test('Home journey script runs at 1440 px and the language switch works', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const violations = await watchViolations(page);
    await page.goto('/');
    await expect(page.locator('[data-home]')).toHaveAttribute('data-journey', 'on', {
      timeout: 8000,
    });
    await page
      .locator('header')
      .first()
      .locator('a[hreflang="es"]:visible')
      .click();
    await expect(page).toHaveURL((url) => url.pathname === '/es');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await hydrated(page);
    await expect(page.locator('[data-home]')).toHaveAttribute('data-journey', 'on', {
      timeout: 8000,
    });
    expect(await violations()).toEqual([]);
  });

  for (const [path, lang, text] of [
    ['/this/does/not-exist', 'en', "This page doesn't exist."],
    ['/es/esta/no-existe', 'es', 'Esta página no existe.'],
  ] as const) {
    test(`404 ${path}: enforced CSP, status 404, noindex, hydrates without violations`, async ({
      page,
    }) => {
      const { html } = await expectHeaderAndNonces(page, path, 404);
      expect(html).toMatch(/<meta name="robots" content="noindex/);
      const violations = await watchViolations(page);
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await hydrated(page);
      await expect(page.locator('main')).toContainText(text);
      expect(await violations()).toEqual([]);
    });
  }

  test('/admin/login: stricter policy, hydrates, zero violations', async ({ page }) => {
    const { csp } = await expectHeaderAndNonces(page, '/admin/login');
    for (const host of Object.values(HOSTS)) expect(csp).not.toContain(host);
    const violations = await watchViolations(page);
    await page.goto('/admin/login');
    await hydrated(page);
    await expect(page.locator('form').first()).toBeVisible();
    await page.waitForTimeout(1000);
    expect(await violations()).toEqual([]);
  });
});

test.describe('enforced CSP with every integration accepted', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test.beforeEach(async ({ page, baseURL }) => {
    test.skip(!(await requireOverrides(page, baseURL ?? '')), 'server built without test overrides');
  });

  for (const path of ['/', '/es/como-funciona', '/contact']) {
    test(`${path}: vendor loaders run under the policy`, async ({ page, context, baseURL }) => {
      await setTrackingOverride(context, baseURL ?? '');
      const thirdParty = await interceptThirdParty(page);
      const violations = await watchViolations(page);
      await page.goto(path);
      await waitForBanner(page);
      const t = consentMessages[path.startsWith('/es') ? 'es' : 'en'];
      await banner(page).getByRole('button', { name: t.banner.acceptAll }).click();
      await expect
        .poll(() => hostsOf(thirdParty).size, { timeout: 10_000 })
        .toBeGreaterThanOrEqual(5);
      for (const host of Object.values(HOSTS)) expect(hostsOf(thirdParty), host).toContain(host);
      // Loaders carry the page nonce (GTM hands it to Custom HTML tags).
      const nonces = await page
        .locator('script[data-walle-tracking]')
        .evaluateAll((nodes) => nodes.map((node) => (node as HTMLScriptElement).nonce));
      expect(nonces.length).toBeGreaterThanOrEqual(5);
      for (const nonce of nonces) expect(nonce).not.toBe('');
      await page.waitForTimeout(500);
      expect(await violations()).toEqual([]);
    });
  }

  test('GTM: the container loads under the policy', async ({ page, context, baseURL }) => {
    await setTrackingOverride(context, baseURL ?? '', { gtm: { id: 'GTM-E2ETEST', enabled: true } });
    const thirdParty = await interceptThirdParty(page);
    const violations = await watchViolations(page);
    await page.goto('/');
    await waitForBanner(page);
    await banner(page).getByRole('button', { name: consentMessages.en.banner.acceptAll }).click();
    await expect
      .poll(() => thirdParty.some((url) => url.includes('/gtm.js?id=GTM-E2ETEST')), {
        timeout: 10_000,
      })
      .toBe(true);
    await page.waitForTimeout(500);
    expect(await violations()).toEqual([]);
  });
});

test.describe('campaign landing', () => {
  const run = randomBytes(3).toString('hex');
  const slug = `e2e-csp-${run}`;

  test.beforeAll(async () => {
    const { error } = await db()
      .from('landing_pages')
      .insert({
        translation_key: `e2e-csp-${run}`,
        locale: 'en',
        slug,
        internal_name: `E2E CSP ${run}`,
        vertical: 'rentals',
        content: {
          headline: 'E2E CSP headline',
          subheadline: 'E2E subheadline.',
          benefits: [1, 2, 3].map((n) => ({ title: `E2E benefit ${n}`, body: `E2E body ${n}.` })),
          ctaLabel: 'Request access',
        },
        headline_variants: [],
        form_variant: 'default',
        is_published: true,
        noindex: true,
      });
    expect(error).toBeNull();
  });

  test.afterAll(async () => {
    const { error } = await db().from('landing_pages').delete().eq('translation_key', `e2e-csp-${run}`);
    expect(error).toBeNull();
  });

  test('landing: header, nonces, hydration, zero violations', async ({ page }) => {
    await expectHeaderAndNonces(page, `/lp/${slug}`);
    const violations = await watchViolations(page);
    await page.goto(`/lp/${slug}`);
    await hydrated(page);
    await expect(page.locator('h1')).toContainText('E2E CSP headline');
    // Client validation runs (React Hook Form): submitting empty shows field errors.
    await page.locator('#lead-form button[type="submit"]').click();
    await expect(page.locator('#lead-form [aria-invalid="true"]').first()).toBeVisible();
    expect(await violations()).toEqual([]);
  });
});

test('non-HTML routes get the minimal policy', async ({ request }) => {
  for (const path of ['/sitemap.xml', '/robots.txt', '/api/track']) {
    const response = await request.get(path);
    expect(response.headers()['content-security-policy'], path).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  }
});
