import { expect, test } from '@playwright/test';
import { routing } from '../../src/lib/i18n/routing';
import { externalPath, other, routeKeys } from './helpers';

const names = { en: 'English', es: 'Español' } as const;

test.use({ viewport: { width: 1440, height: 900 } });

for (const locale of routing.locales) {
  for (const key of routeKeys) {
    const from = externalPath(locale, key);
    const to = externalPath(other(locale), key);

    test(`${locale} ${from} switches to ${to} and back`, async ({ page }) => {
      await page.goto(from);
      const header = page.locator('header').first();

      const current = header.locator(`a[hreflang="${locale}"]:visible`);
      await expect(current).toHaveAttribute('aria-current', 'true');
      await expect(current).toHaveAccessibleName(names[locale]);

      const target = header.locator(`a[hreflang="${other(locale)}"]:visible`);
      await expect(target).toHaveAttribute('hreflang', other(locale));
      await target.click();
      await expect(page).toHaveURL((url) => url.pathname === to);
      await expect(page.locator('html')).toHaveAttribute('lang', other(locale));

      await page
        .locator('header')
        .first()
        .locator(`a[hreflang="${locale}"]:visible`)
        .click();
      await expect(page).toHaveURL((url) => url.pathname === from);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
    });
  }
}
