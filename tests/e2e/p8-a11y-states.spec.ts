import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Phase 8 · axe (WCAG 2.2 A/AA + best practices) on the interactive states that the page-level
// suite (a11y.spec.ts) does not reach: mobile menu, FAQ open, cookie preferences dialog and the
// pinned journey mid-scroll (inactive steps at 60% opacity).

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function axe(page: Page, include?: string) {
  await page.evaluate(() => document.fonts.ready);
  const builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder.include(include);
  const results = await builder.analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

const pages = {
  en: { home: '/', how: '/how-it-works', open: 'Open menu', choose: 'Choose' },
  es: { home: '/es', how: '/es/como-funciona', open: 'Abrir menú', choose: 'Elegir' },
} as const;

for (const locale of ['en', 'es'] as const) {
  const p = pages[locale];

  test(`${locale}: mobile menu open (390)`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(p.home);
    await page.getByRole('button', { name: p.open }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(700);
    expect(await axe(page)).toEqual([]);
  });

  for (const width of [390, 1440]) {
    test(`${locale}: FAQ item open (${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.how);
      const item = page.locator('[data-faq] details').nth(1);
      await item.locator('summary').click();
      await expect(item).toHaveAttribute('open', '');
      await page.waitForTimeout(700);
      expect(await axe(page, '[data-faq]')).toEqual([]);
    });

    test(`${locale}: cookie preferences dialog (${width})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.home);
      const banner = page.getByTestId('consent-banner');
      await expect(banner).toBeVisible();
      await banner.getByRole('button', { name: p.choose }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.waitForTimeout(700);
      expect(await axe(page)).toEqual([]);
      // Modal: Tab stays inside, Esc closes and focus returns to the opener.
      for (let i = 0; i < 10; i += 1) {
        await page.keyboard.press('Tab');
        expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(banner.getByRole('button', { name: p.choose })).toBeFocused();
    });
  }

  for (const progress of [0.12, 0.45, 0.7]) {
    test(`${locale}: pinned journey at ${progress} (1440)`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(p.home);
      await expect(page.locator('[data-home]')).toHaveAttribute('data-journey', 'on', {
        timeout: 8000,
      });
      await page.evaluate((s) => {
        const pin = document.querySelector<HTMLElement>('[data-journey-pin]')!;
        const top = pin.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, top + (pin.offsetHeight - window.innerHeight) * s);
      }, progress);
      await expect(page.locator('[data-home]')).toHaveAttribute('data-phase', 'pin');
      await page.waitForTimeout(800);
      // Inactive steps really are dimmed (0.72 on the cream section: 0.6 ink falls to 4.25:1) and still
      // pass contrast (axe composites opacity).
      const opacities = await page
        .locator('[data-step-item]')
        .evaluateAll((items) => items.map((item) => getComputedStyle(item).opacity));
      expect(opacities.filter((o) => o === '0.72')).toHaveLength(2);
      expect(await axe(page, '[data-journey-pin]')).toEqual([]);
    });
  }
}
