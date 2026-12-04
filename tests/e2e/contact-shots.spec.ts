import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  cleanup,
  contactPath,
  fillLead,
  form,
  identity,
  useIdentity,
  validLead,
  type Locale,
} from './contact-helpers';

/** Screenshots for review: empty, with errors and success, at 390 and 1440, EN and ES. */
const OUT = 'test-results/shots-contact';
mkdirSync(OUT, { recursive: true });

for (const locale of ['en', 'es'] as const satisfies readonly Locale[]) {
  for (const width of [390, 1440]) {
    test(`shots ${locale} ${width}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 900 });
      await page.goto(contactPath[locale]);
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `${OUT}/${locale}-${width}-empty.png`, fullPage: true });

      await form(page, locale).submit.click();
      await expect(form(page, locale).name).toBeFocused();
      await page.screenshot({ path: `${OUT}/${locale}-${width}-errors.png`, fullPage: true });

      const person = identity(`shots-${locale}-${width}`);
      try {
        await useIdentity(page, person);
        await page.reload();
        await fillLead(page, locale, validLead(person));
        await form(page, locale).submit.click();
        await expect(page.getByTestId('lead-success')).toBeVisible({ timeout: 30_000 });
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${OUT}/${locale}-${width}-success-viewport.png` });
        await page.screenshot({ path: `${OUT}/${locale}-${width}-success.png`, fullPage: true });
      } finally {
        await cleanup(person);
      }
    });
  }
}
