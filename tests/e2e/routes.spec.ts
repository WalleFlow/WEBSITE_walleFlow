import { expect, test } from '@playwright/test';
import { pathnames, routing, type AppLocale } from '../../src/lib/i18n/routing';

function externalPath(locale: AppLocale, key: keyof typeof pathnames): string {
  const path = pathnames[key][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

for (const locale of routing.locales) {
  for (const key of Object.keys(pathnames) as (keyof typeof pathnames)[]) {
    const path = externalPath(locale, key);

    test(`${locale} ${path} responds 200 with lang and a single H1`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).not.toBeEmpty();
    });
  }

  test(`${locale} unknown path renders the localized 404`, async ({ page }) => {
    const prefix = locale === routing.defaultLocale ? '' : `/${locale}`;
    const response = await page.goto(`${prefix}/this/does/not-exist`);
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(
      locale === 'es' ? 'Esta página no existe.' : "This page doesn't exist.",
    );
  });
}
