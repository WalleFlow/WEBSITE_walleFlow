import { expect, test, type Page } from '@playwright/test';

// Phase 3 · Home: the hero choreography, the pinned settlement journey and reduced motion.

const home = (page: Page) => page.locator('[data-home]');

async function scrollToJourneyProgress(page: Page, progress: number) {
  await page.evaluate((p) => {
    const pin = document.querySelector<HTMLElement>('[data-journey-pin]')!;
    const top = pin.getBoundingClientRect().top + window.scrollY;
    const range = pin.offsetHeight - window.innerHeight;
    window.scrollTo(0, top + range * p);
  }, progress);
}

test.describe('home with motion, wide screen (pinned journey)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the hero drop lands and hands off to the journey', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(home(page)).toHaveAttribute('data-journey', 'on', { timeout: 8000 });
    await expect(home(page)).toHaveAttribute('data-hero-drop', 'done');
  });

  test('the journey advances step by step and settles in gold', async ({ page }) => {
    await page.goto('/');
    await expect(home(page)).toHaveAttribute('data-journey', 'on', { timeout: 8000 });

    await scrollToJourneyProgress(page, 0.1);
    await expect(home(page)).toHaveAttribute('data-phase', 'pin');
    await expect(home(page)).toHaveAttribute('data-step', '1');
    await expect(page.locator('[data-stage="1"]')).toBeVisible();

    await scrollToJourneyProgress(page, 0.45);
    await expect(home(page)).toHaveAttribute('data-step', '2');
    await expect(home(page)).toHaveAttribute('data-lit', /approved/);
    await expect(home(page)).not.toHaveAttribute('data-settled', '');

    await scrollToJourneyProgress(page, 0.92);
    await expect(home(page)).toHaveAttribute('data-step', '3');
    await expect(home(page)).toHaveAttribute('data-settled', '');
    await expect(page.locator('[data-wallet-value]')).toHaveText('232.80', { timeout: 3000 });
    const gold = page.locator('[data-panel-drop] [data-drop-gold]');
    await expect.poll(() => gold.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');

    // Scrolling back un-settles it.
    await scrollToJourneyProgress(page, 0.1);
    await expect(home(page)).not.toHaveAttribute('data-settled', '');
  });

  test('the trail follows the drop', async ({ page }) => {
    await page.goto('/');
    await expect(home(page)).toHaveAttribute('data-journey', 'on', { timeout: 8000 });
    await scrollToJourneyProgress(page, 0.5);
    const scale = await page
      .locator('[data-panel-trail]')
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).d);
    expect(scale).toBeGreaterThan(0.2);
  });
});

test.describe('home on a phone (vertical journey)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('steps are a plain sequence and every step stays readable', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-journey-panel]')).not.toHaveCSS('position', 'sticky');
    for (const step of ['1', '2', '3']) {
      const item = page.locator(`[data-step-item="${step}"]`);
      await item.scrollIntoViewIfNeeded();
      await expect(item).toHaveCSS('opacity', '1');
      await expect(page.locator(`[data-stage="${step}"]`)).toBeVisible();
    }
  });
});

test.describe('home with reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('no choreography, no pin, final states visible', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1200);
    await expect(home(page)).not.toHaveAttribute('data-journey', 'on');
    await expect(page.locator('[data-hero-run]')).toBeHidden();
    await expect(page.locator('[data-journey-panel]')).not.toHaveCSS('position', 'sticky');
    await expect(page.locator('[data-wallet-value]')).toHaveText('232.80');
    for (const step of ['1', '2', '3']) {
      await expect(page.locator(`[data-step-item="${step}"]`)).toHaveCSS('opacity', '1');
      await expect(page.locator(`[data-stage="${step}"]`)).toBeVisible();
    }
    // Solid section backgrounds, no blend layers.
    await expect(page.locator('[data-blend-layer]').first()).toBeHidden();
    const lenis = await page.evaluate(() => document.documentElement.classList.contains('lenis'));
    expect(lenis).toBe(false);
  });
});
