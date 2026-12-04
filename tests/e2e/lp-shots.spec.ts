import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { db } from './contact-helpers';
import { banner, consentMessages, waitForBanner } from './tracking-helpers';

/**
 * Screenshots of a campaign landing (top, sticky CTA on mobile, full page) at 390 and 1440, EN and
 * ES. Uses the approved copy of the seeded example landing on a temporary published copy.
 */
const OUT = 'test-results/shots-lp';
mkdirSync(OUT, { recursive: true });
const run = randomBytes(3).toString('hex');
const key = `e2e-shots-${run}`;
const slugs = { en: `e2e-shots-${run}`, es: `e2e-capturas-${run}` } as const;

test.beforeAll(async () => {
  const { data, error } = await db()
    .from('landing_pages')
    .select('locale, vertical, content, headline_variants, form_variant')
    .eq('translation_key', 'example-rentals');
  expect(error).toBeNull();
  expect(data).toHaveLength(2);
  const rows = (data ?? []).map((row) => ({
    ...row,
    translation_key: key,
    slug: slugs[row.locale as 'en' | 'es'],
    internal_name: `E2E shots ${run}`,
    is_published: true,
    noindex: true,
  }));
  const insert = await db().from('landing_pages').insert(rows);
  expect(insert.error).toBeNull();
});

test.afterAll(async () => {
  const { error } = await db().from('landing_pages').delete().eq('translation_key', key);
  expect(error).toBeNull();
});

for (const locale of ['en', 'es'] as const) {
  for (const width of [390, 1440]) {
    test(`lp shots ${locale} ${width}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.goto(`${locale === 'en' ? '' : '/es'}/lp/${slugs[locale]}`);
      await page.evaluate(() => document.fonts.ready);
      await waitForBanner(page);
      await banner(page)
        .getByRole('button', { name: consentMessages[locale].banner.reject })
        .click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-top.png` });
      if (width < 768) {
        await page.evaluate(() => window.scrollTo(0, window.innerHeight * 1.6));
        await page.waitForTimeout(600);
        await page.screenshot({ path: `${OUT}/${locale}-${width}-sticky.png` });
      }
      await page.screenshot({ path: `${OUT}/${locale}-${width}-full.png`, fullPage: true });
    });
  }
}
