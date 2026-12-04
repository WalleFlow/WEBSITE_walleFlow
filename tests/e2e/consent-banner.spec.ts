import { expect, test } from '@playwright/test';
import {
  banner,
  consentCookie,
  consentMessages,
  emulateGpc,
  HOSTS,
  hostsOf,
  interceptThirdParty,
  nonNecessaryCookies,
  preferences,
  requireOverrides,
  setTrackingOverride,
  waitForBanner,
} from './tracking-helpers';

/*
 * Consent layer with fake IDs for every integration (D-081): nothing third-party and no
 * non-necessary cookie before a choice; "Accept all" loads the scripts, "Reject" loads none,
 * GPC keeps marketing off, and the preferences sheet can be reopened from the footer.
 */

const paths = { en: '/', es: '/es' } as const;

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!(await requireOverrides(page, baseURL ?? '')), 'server built without test overrides');
});

for (const locale of ['en', 'es'] as const) {
  const t = consentMessages[locale];

  test(`before consent (${locale}): zero third-party requests and zero non-necessary cookies`, async ({
    page,
    context,
    baseURL,
  }) => {
    await setTrackingOverride(context, baseURL ?? '');
    const thirdParty = await interceptThirdParty(page);
    await page.goto(paths[locale]);
    await waitForBanner(page);
    await expect(banner(page)).toContainText(t.banner.title);
    // Give any (wrongly) deferred loader time to fire, then scroll to trigger lazy work.
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(1500);
    expect(thirdParty).toEqual([]);
    expect(await nonNecessaryCookies(context)).toEqual([]);
    expect(await page.locator('script[data-walle-tracking]').count()).toBe(0);
  });
}

test('"Accept all" loads every integration and stores the choice', async ({
  page,
  context,
  baseURL,
}) => {
  await setTrackingOverride(context, baseURL ?? '');
  const thirdParty = await interceptThirdParty(page);
  await page.goto('/');
  await waitForBanner(page);
  await banner(page).getByRole('button', { name: consentMessages.en.banner.acceptAll }).click();
  await expect(banner(page)).toBeHidden();

  await expect.poll(() => hostsOf(thirdParty).size, { timeout: 10_000 }).toBeGreaterThanOrEqual(5);
  const hosts = hostsOf(thirdParty);
  for (const host of Object.values(HOSTS)) expect(hosts, host).toContain(host);
  expect(await consentCookie(context)).toMatchObject({ analytics: true, marketing: true });

  // The choice persists: no banner on the next page, scripts load straight away.
  await page.goto('/how-it-works');
  await expect(page.locator('script[data-walle-tracking]').first()).toBeAttached();
  await page.waitForTimeout(500);
  await expect(banner(page)).toBeHidden();
});

test('"Reject" loads nothing and keeps non-necessary cookies away', async ({
  page,
  context,
  baseURL,
}) => {
  await setTrackingOverride(context, baseURL ?? '');
  const thirdParty = await interceptThirdParty(page);
  await page.goto('/es');
  await waitForBanner(page);
  await banner(page).getByRole('button', { name: consentMessages.es.banner.reject }).click();
  await expect(banner(page)).toBeHidden();
  await page.goto('/es/como-funciona');
  await page.waitForTimeout(1500);
  expect(thirdParty).toEqual([]);
  expect(await consentCookie(context)).toMatchObject({ analytics: false, marketing: false });
  expect((await nonNecessaryCookies(context)).filter((name) => name !== 'walle_consent')).toEqual(
    [],
  );
});

test('GPC: "Accept all" grants analytics only; marketing hosts never load', async ({
  page,
  context,
  baseURL,
}) => {
  await setTrackingOverride(context, baseURL ?? '');
  await emulateGpc(page);
  const thirdParty = await interceptThirdParty(page);
  await page.goto('/');
  await waitForBanner(page);
  await banner(page).getByRole('button', { name: consentMessages.en.banner.acceptAll }).click();
  await expect.poll(() => hostsOf(thirdParty).has(HOSTS.google), { timeout: 10_000 }).toBe(true);
  await page.waitForTimeout(1500);
  const hosts = hostsOf(thirdParty);
  expect(hosts).toContain(HOSTS.clarity);
  for (const host of [HOSTS.meta, HOSTS.tiktok, HOSTS.linkedin]) expect(hosts).not.toContain(host);
  expect(await consentCookie(context)).toMatchObject({ analytics: true, marketing: false });

  // The sheet explains why marketing is locked.
  await page.getByRole('button', { name: consentMessages.en.footer.cookieSettings }).click();
  await expect(preferences(page)).toContainText(consentMessages.en.preferences.gpc);
  await expect(
    preferences(page).getByRole('switch', { name: consentMessages.en.categories.marketing.name }),
  ).toBeDisabled();
});

test('preferences: open from the banner, Esc closes, reopen from the footer, save a choice', async ({
  page,
  context,
  baseURL,
}) => {
  const t = consentMessages.en;
  await setTrackingOverride(context, baseURL ?? '');
  await interceptThirdParty(page);
  await page.goto('/');
  await waitForBanner(page);

  await banner(page).getByRole('button', { name: t.banner.choose }).click();
  const sheet = preferences(page);
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('switch', { name: t.categories.necessary.name })).toBeDisabled();
  await expect(sheet.getByRole('switch', { name: t.categories.necessary.name })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  // Still undecided: the banner comes back; the footer entry reopens the sheet too.
  await expect(banner(page)).toBeVisible();
  await page.getByRole('button', { name: t.footer.cookieSettings }).click();
  await expect(sheet).toBeVisible();
  // Focus stays inside the modal sheet.
  for (let i = 0; i < 8; i += 1) await page.keyboard.press('Tab');
  expect(await sheet.evaluate((node) => node.contains(document.activeElement))).toBe(true);

  await sheet.getByRole('switch', { name: t.categories.analytics.name }).check();
  await sheet.getByRole('button', { name: t.preferences.save }).click();
  await expect(sheet).toBeHidden();
  await expect(banner(page)).toBeHidden();
  expect(await consentCookie(context)).toMatchObject({ analytics: true, marketing: false });

  // Reopen after deciding: the saved state is shown.
  await page.getByRole('button', { name: t.footer.cookieSettings }).click();
  await expect(sheet.getByRole('switch', { name: t.categories.analytics.name })).toBeChecked();
  await expect(sheet.getByRole('switch', { name: t.categories.marketing.name })).not.toBeChecked();
});

test('US opt-out mode: a US visitor gets measurement by default and still sees the notice', async ({
  page,
  context,
  baseURL,
}) => {
  await setTrackingOverride(context, baseURL ?? '', { consentMode: 'us-opt-out' });
  await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'US' });
  const thirdParty = await interceptThirdParty(page);
  await page.goto('/');
  await waitForBanner(page);
  await expect.poll(() => hostsOf(thirdParty).has(HOSTS.meta), { timeout: 10_000 }).toBe(true);
  expect((await context.cookies()).find((cookie) => cookie.name === 'walle_geo')?.value).toBe('US');
  expect(await consentCookie(context)).toBeNull();

  // Rejecting from the notice stops it for the next pages.
  await banner(page).getByRole('button', { name: consentMessages.en.banner.reject }).click();
  expect(await consentCookie(context)).toMatchObject({ analytics: false, marketing: false });
});

test('US opt-out mode: visitors outside the US stay opt-in', async ({ page, context, baseURL }) => {
  await setTrackingOverride(context, baseURL ?? '', { consentMode: 'us-opt-out' });
  await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'ES' });
  const thirdParty = await interceptThirdParty(page);
  await page.goto('/es');
  await waitForBanner(page);
  await page.waitForTimeout(1500);
  expect(thirdParty).toEqual([]);
});
