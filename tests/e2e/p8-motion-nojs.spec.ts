import { expect, test } from '@playwright/test';
import { allPaths } from './helpers';

// Phase 8 · reduced motion, no-JS and the wallet figure.

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('home: no Lenis, no pin, no drop, final states shown', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(1500);
    const state = await page.evaluate(() => {
      const root = document.querySelector<HTMLElement>('[data-home]')!;
      const pin = document.querySelector<HTMLElement>('[data-journey-pin]')!;
      const gold = document.querySelector<HTMLElement>('[data-wallet-status] [data-drop-gold]')!;
      return {
        lenis: document.documentElement.classList.contains('lenis'),
        journey: root.dataset.journey ?? null,
        blend: 'blend' in root.dataset,
        pinTallerThanScreen: pin.offsetHeight > window.innerHeight * 1.5,
        stagesVisible: Array.from(document.querySelectorAll<HTMLElement>('[data-stage]')).every(
          (s) => getComputedStyle(s).opacity === '1',
        ),
        heroRun: getComputedStyle(document.querySelector('[data-hero-run]')!).display,
        wallet: document.querySelector('[data-wallet-value]')!.textContent,
        gold: getComputedStyle(gold).opacity,
      };
    });
    expect(state).toEqual({
      lenis: false,
      journey: null,
      blend: false,
      pinTallerThanScreen: false,
      stagesVisible: true,
      heroRun: 'none',
      wallet: '232.80',
      gold: '1',
    });
    // Scrolling changes nothing.
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(500);
    await expect(page.locator('[data-wallet-value]')).toHaveText('232.80');
  });
});

test.describe('wallet figure with motion on phones', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('keeps 232.80 until the count-up is near, then counts up to it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-home]')).toHaveAttribute('data-journey', 'on', {
      timeout: 8000,
    });
    const wallet = page.locator('[data-wallet-value]');
    await expect(wallet).toHaveText('232.80');
    // Scroll slowly down to the wallet card.
    const target = await page.evaluate(() => {
      const card = document.querySelector('[data-wallet-value]')!;
      return card.getBoundingClientRect().top + window.scrollY;
    });
    let sawZero = false;
    for (let y = 0; y <= target; y += 120) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(40);
      if ((await wallet.textContent()) === '0.00') sawZero = true;
    }
    await page.waitForTimeout(1500);
    await expect(wallet).toHaveText('232.80');
    expect(sawZero).toBe(true); // the count-up ran
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });

  for (const { path } of allPaths.filter((p) => !/not-exist|no-existe/.test(p.path))) {
    test(`${path}: content is in the HTML`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('h1')).not.toHaveText('');
      if (path === '/' || path === '/es') {
        await expect(page.locator('[data-wallet-value]').first()).toHaveText('232.80');
        await expect(page.locator('[data-step-item]')).toHaveCount(3);
        for (const step of await page.locator('[data-step-item]').all())
          await expect(step).toBeVisible();
      }
      const faq = page.locator('[data-faq] details').first();
      if (await faq.count()) {
        await faq.locator('summary').click();
        await expect(faq).toHaveAttribute('open', '');
      }
    });
  }
});

test.describe('without JavaScript, wide screen', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });

  for (const path of ['/', '/es']) {
    test(`${path}: the journey is a plain sequence with every visual shown`, async ({ page }) => {
      await page.goto(path);
      for (const stage of await page.locator('[data-stage]').all()) {
        await expect(stage).toBeVisible();
        expect(await stage.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      }
      await expect(page.locator('[data-wallet-value]')).toHaveText('232.80');
      const pinHeight = await page.locator('[data-journey-pin]').evaluate((el) => (el as HTMLElement).offsetHeight);
      expect(pinHeight).toBeLessThan(2800); // not the 320vh pinned track
    });
  }
});

test('rendered HTML: no dead links', async ({ request }) => {
  const problems: string[] = [];
  for (const { path } of allPaths.filter((p) => !/not-exist|no-existe/.test(p.path))) {
    const html = await (await request.get(path)).text();
    for (const m of html.matchAll(/<a\b([^>]*)>/gi)) {
      const attrs = m[1] ?? '';
      const href = /\shref=(["'])(.*?)\1/i.exec(attrs)?.[2];
      if (href === undefined) problems.push(`${path}: <a> without href`);
      else if (href === '' || href === '#' || /^javascript:/i.test(href))
        problems.push(`${path}: href="${href}"`);
    }
  }
  expect(problems).toEqual([]);
});
