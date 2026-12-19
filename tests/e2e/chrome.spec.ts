import { expect, test } from '@playwright/test';

test.describe('mobile menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [path, open, close] of [
    ['/', 'Open menu', 'Close menu'],
    ['/es', 'Abrir menú', 'Cerrar menú'],
  ] as const) {
    test(`${path}: opens, traps focus, closes with Esc and restores focus`, async ({ page }) => {
      await page.goto(path);
      const trigger = page.getByRole('button', { name: open });
      await expect(trigger).toBeVisible();
      await trigger.click();

      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(dialog.getByRole('button', { name: close })).toBeVisible();

      // Focus never leaves the sheet, forwards or backwards.
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
      }
      for (let i = 0; i < 4; i += 1) {
        await page.keyboard.press('Shift+Tab');
        expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
      }

      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }

  test('close button and link navigation close the sheet', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Close menu' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: 'Open menu' }).click();
    await dialog.getByRole('link', { name: 'Security' }).click();
    await expect(page).toHaveURL(/\/security$/);
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

test.describe('skip link', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('is the first focusable element and moves focus to main', async ({ page }) => {
    await page.goto('/how-it-works');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#main$/);
    await expect(page.locator('main#main')).toBeFocused();
  });
});

test.describe('footer', () => {
  test('shows the exact legal name and links to the six legal pages', async ({ page }) => {
    await page.goto('/');
    const footer = page.locator('footer');
    await expect(footer).toContainText('Worldwide Asset Liquidity & Ledger Exchange LLC');
    for (const path of [
      '/legal/terms',
      '/legal/privacy',
      '/legal/cookies',
      '/legal/acceptable-use',
      '/legal/refunds',
      '/legal/disclosures',
    ]) {
      await expect(footer.locator(`a[href="${path}"]`)).toHaveCount(1);
    }
    await expect(footer.locator('a[href="#"]')).toHaveCount(0);
  });
});

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('nav never hides or compacts and pages stay usable', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/legal/privacy');
    const pill = page.locator('header [data-nav-pill]');
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(400);
    await expect(pill).not.toHaveAttribute('data-hidden', '');
    await expect(pill).not.toHaveAttribute('data-compact', '');
    await expect(page.getByRole('link', { name: 'Request access' }).first()).toBeInViewport();

    await page.getByRole('link', { name: 'Español' }).first().click();
    await expect(page).toHaveURL(/\/es\/legal\/privacidad$/);
    expect(errors).toEqual([]);
  });

  test('mobile menu opens and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

test.describe('motion', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('nav compacts after 80px of scroll', async ({ page }) => {
    await page.goto('/legal/privacy');
    const pill = page.locator('header [data-nav-pill]');
    await expect(pill).not.toHaveAttribute('data-compact', '');
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect(pill).toHaveAttribute('data-compact', '');
  });
});
