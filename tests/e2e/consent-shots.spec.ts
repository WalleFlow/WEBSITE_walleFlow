import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { banner, consentMessages, preferences, waitForBanner } from './tracking-helpers';

/** Screenshots for review: banner open, banner closed, preferences sheet; 390 and 1440, EN and ES. */
const OUT = 'test-results/shots-consent';
mkdirSync(OUT, { recursive: true });

const home = { en: '/', es: '/es' } as const;

for (const locale of ['en', 'es'] as const) {
  for (const width of [390, 1440]) {
    test(`consent shots ${locale} ${width}`, async ({ page }) => {
      test.setTimeout(60_000);
      const t = consentMessages[locale];
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(home[locale]);
      await page.evaluate(() => document.fonts.ready);
      await waitForBanner(page);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-banner-open.png` });

      await banner(page).getByRole('button', { name: t.banner.choose }).click();
      await expect(preferences(page)).toBeVisible();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-preferences.png` });

      await preferences(page).getByRole('button', { name: t.preferences.save }).click();
      await expect(banner(page)).toBeHidden();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-banner-closed.png` });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-footer.png` });
    });
  }
}
