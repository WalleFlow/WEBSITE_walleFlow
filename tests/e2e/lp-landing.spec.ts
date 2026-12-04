import { randomBytes } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { leadRateLimitKeys } from '../../src/lib/security/hash';
import { db, messages as contactMessages } from './contact-helpers';
import {
  banner,
  captureDebugEvents,
  consentMessages,
  interceptThirdParty,
  requireOverrides,
  setTrackingOverride,
  waitForBanner,
} from './tracking-helpers';

/*
 * Campaign landings: a landing PUBLISHED only for this test (slug e2e-…, EN and ES), created and
 * deleted with the secret key. Leads use @lp.e2e.walleflow.test and IPv6 documentation addresses;
 * every row the test creates (landings, leads, rate-limit hits) is removed afterwards.
 */

const LP_DOMAIN = 'lp.e2e.walleflow.test';
const run = randomBytes(3).toString('hex');
const slugs = { en: `e2e-boats-${run}`, es: `e2e-botes-${run}` } as const;
const headlines = {
  en: { base: 'E2E default headline', fast: 'E2E fast variant headline' },
  es: { base: 'Titular E2E por defecto', fast: 'Titular E2E variante rápida' },
} as const;
const thankYou = { en: '/thank-you', es: '/es/gracias' } as const;
const created: { email: string; ip: string }[] = [];

function salt(): string {
  const value = process.env.IP_HASH_SALT;
  if (!value) throw new Error('IP_HASH_SALT is missing (.env.local)');
  return value;
}

test.beforeAll(async () => {
  const rows = (['en', 'es'] as const).map((locale) => ({
    translation_key: `e2e-${run}`,
    locale,
    slug: slugs[locale],
    internal_name: `E2E ${run}`,
    vertical: 'rentals',
    content: {
      headline: headlines[locale].base,
      subheadline: locale === 'en' ? 'E2E subheadline.' : 'Subtítulo E2E.',
      benefits: [1, 2, 3].map((n) => ({ title: `E2E benefit ${n}`, body: `E2E body ${n}.` })),
      ctaLabel: locale === 'en' ? 'Request access' : 'Solicitar acceso',
    },
    headline_variants: [{ key: 'fast', headline: headlines[locale].fast }],
    form_variant: 'default',
    is_published: true,
    noindex: true,
  }));
  const { error } = await db().from('landing_pages').insert(rows);
  expect(error).toBeNull();
});

test.afterAll(async () => {
  const landings = await db().from('landing_pages').delete().eq('translation_key', `e2e-${run}`);
  expect(landings.error).toBeNull();
  if (created.length > 0) {
    // Only this worker's leads: other workers may still be running (fullyParallel).
    const leads = await db()
      .from('leads')
      .delete()
      .in(
        'email',
        created.map((who) => who.email),
      );
    expect(leads.error).toBeNull();
    const keys = created.flatMap((who) => {
      const pair = leadRateLimitKeys(salt(), who.ip, who.email);
      return [pair.ip, pair.email];
    });
    const hits = await db().from('rate_limit_hits').delete().in('key', keys);
    expect(hits.error).toBeNull();
  }
});

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!(await requireOverrides(page, baseURL ?? '')), 'server built without test overrides');
});

function lpPath(locale: 'en' | 'es', query = '') {
  return `${locale === 'en' ? '' : '/es'}/lp/${slugs[locale]}${query}`;
}

async function fillShortForm(page: Page, locale: 'en' | 'es', email: string) {
  const t = contactMessages[locale].form;
  const root = page.locator('#lead-form');
  await root.getByLabel(t.name, { exact: true }).fill('Ana Prueba');
  await root.getByLabel(t.email, { exact: true }).fill(email);
  await root.getByLabel(t.company, { exact: true }).fill('E2E Boats LLC');
  await root.getByLabel(t.businessType, { exact: true }).selectOption('rentals');
  await root.getByLabel(t.monthlyVolume, { exact: true }).selectOption('lt_10k');
  await root
    .getByRole('checkbox', { name: locale === 'en' ? /Privacy Policy/ : /Política de privacidad/ })
    .check();
  return root.getByRole('button', { name: t.submit });
}

for (const locale of ['en', 'es'] as const) {
  test(`landing (${locale}): renders, noindex, variants only from the admin`, async ({ page }) => {
    const response = await page.goto(lpPath(locale));
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveText(headlines[locale].base);
    await expect(page.locator('main')).toHaveAttribute('data-variant', 'default');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    // Minimal layout: no site navigation, the form is on the page, the legal name is in the footer.
    await expect(page.locator('#lead-form form')).toBeVisible();
    await expect(page.locator('nav[aria-label] a[href="/how-it-works"]')).toHaveCount(0);

    await page.goto(lpPath(locale, '?v=fast'));
    await expect(page.locator('h1')).toHaveText(headlines[locale].fast);
    await expect(page.locator('main')).toHaveAttribute('data-variant', 'fast');

    await page.goto(lpPath(locale, '?v=%3Cscript%3Ealert(1)%3C/script%3E'));
    await expect(page.locator('h1')).toHaveText(headlines[locale].base);
    await expect(page.locator('main')).toHaveAttribute('data-variant', 'default');
  });

  test(`landing (${locale}): submit → thank-you, generate_lead fired once even after reload`, async ({
    page,
    context,
    baseURL,
  }) => {
    test.setTimeout(90_000);
    const who = {
      email: `lp-${locale}-${Date.now()}-${randomBytes(3).toString('hex')}@${LP_DOMAIN}`,
      ip: `2001:db8:1b:${randomBytes(2).toString('hex')}::${randomBytes(2).toString('hex')}`,
    };
    created.push(who);
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': who.ip });
    await setTrackingOverride(context, baseURL ?? '', { testMode: true });
    await interceptThirdParty(page);
    const events = captureDebugEvents(page);

    await page.goto(lpPath(locale, '?v=fast&utm_source=e2e&utm_campaign=lp'));
    await waitForBanner(page);
    await banner(page)
      .getByRole('button', { name: consentMessages[locale].banner.acceptAll })
      .click();
    const submit = await fillShortForm(page, locale, who.email);
    await submit.click();
    await page.waitForURL(`**${thankYou[locale]}`, { timeout: 30_000 });

    const fired = () => events.filter(([name]) => name === 'generate_lead');
    await expect.poll(() => fired().length).toBe(1);
    expect(fired()[0]?.[1]).toMatchObject({
      business_type: 'rentals',
      monthly_volume: 'lt_10k',
      locale,
      form_variant: 'short',
      landing_slug: slugs[locale],
    });

    await page.reload();
    await page.waitForTimeout(1500);
    expect(fired()).toHaveLength(1);

    const { data, error } = await db()
      .from('leads')
      .select('landing_slug, source_path, utm_source, event_id')
      .eq('email', who.email);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(data?.[0]?.landing_slug).toBe(slugs[locale]);
    expect(data?.[0]?.event_id).toBe(fired()[0]?.[1].event_id);
  });
}

test('drafts and unknown slugs are 404', async ({ page }) => {
  expect((await page.goto('/lp/boat-and-car-rentals'))?.status()).toBe(404);
  expect((await page.goto('/es/lp/no-existe-e2e'))?.status()).toBe(404);
});
