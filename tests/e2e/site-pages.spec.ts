import { expect, test, type Page } from '@playwright/test';
import { routing } from '../../src/lib/i18n/routing';
import settings from '../../src/content/defaults/settings.json' with { type: 'json' };
import { externalPath, routeKeys } from './helpers';

// Phase 3 · public pages: structure, content plumbing and localization of every page.

const legalKeys = routeKeys.filter((key) => key.startsWith('/legal/'));

async function headingLevels(page: Page): Promise<number[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('main h1, main h2, main h3, main h4')]
      .filter((el) => (el as HTMLElement).offsetParent !== null || el.getClientRects().length > 0)
      .map((el) => Number(el.tagName.slice(1))),
  );
}

test.describe('every page', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const locale of routing.locales) {
    for (const key of routeKeys) {
      const path = externalPath(locale, key);

      test(`${path}: one H1, no skipped heading levels, no raw placeholders`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('h1')).toHaveCount(1);

        const levels = await headingLevels(page);
        expect(levels[0]).toBe(1);
        for (let i = 1; i < levels.length; i += 1) {
          expect(levels[i]! - levels[i - 1]!, `heading ${i} jumps a level`).toBeLessThanOrEqual(1);
        }

        const html = await page.content();
        expect(html).not.toContain('{{');
        expect(html).not.toContain('[[cookie-table]]');
        await expect(page.locator('a[href="#"], a:not([href])')).toHaveCount(0);
        await expect(page.locator('footer')).toContainText(settings.legalName);
      });

      test(`${path}: internal links stay in ${locale}`, async ({ page }) => {
        await page.goto(path);
        const hrefs = await page
          .locator('a[href^="/"]:not([hreflang])')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
        expect(hrefs.length).toBeGreaterThan(0);
        for (const href of hrefs) {
          if (href.startsWith('/admin')) continue;
          if (locale === 'es') expect(href, href).toMatch(/^\/es(\/|$|#)/);
          else expect(href, href).not.toMatch(/^\/es(\/|$)/);
        }
      });
    }
  }
});

test.describe('indexing', () => {
  test('thank-you is noindex, the other pages are indexable', async ({ page }) => {
    for (const locale of routing.locales) {
      await page.goto(externalPath(locale, '/thank-you'));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      await page.goto(externalPath(locale, '/how-it-works'));
      const robots = page.locator('meta[name="robots"]');
      if ((await robots.count()) > 0) await expect(robots).not.toHaveAttribute('content', /noindex/);
    }
  });
});

test.describe('legal documents', () => {
  for (const locale of routing.locales) {
    for (const key of legalKeys) {
      const path = externalPath(locale, key);

      test(`${path}: exact legal name, version, working table of contents`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(path);
        await expect(page.locator('main')).toContainText(settings.legalName);
        await expect(page.locator('main')).toContainText(/(Version|Versión) \d/);

        const toc = page.locator('main nav[aria-label] a[href^="#"]:visible');
        const count = await toc.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i += 1) {
          const id = (await toc.nth(i).getAttribute('href'))!.slice(1);
          await expect(page.locator(`h2[id="${id}"]`)).toHaveCount(1);
        }
        await toc.last().click();
        const lastId = (await toc.last().getAttribute('href'))!.slice(1);
        await expect(page.locator(`h2[id="${lastId}"]`)).toBeInViewport();
      });
    }

    test(`${locale} cookie policy renders the first-party cookie table`, async ({ page }) => {
      await page.goto(externalPath(locale, '/legal/cookies'));
      const table = page.locator('main table');
      await expect(table).toHaveCount(1);
      await expect(table.locator('caption')).toHaveCount(1);
      await expect(table.locator('th[scope="col"]')).toHaveCount(5);
      await expect(table).toContainText('walle_consent');
    });

    test(`${locale} privacy policy links its email addresses`, async ({ page }) => {
      await page.goto(externalPath(locale, '/legal/privacy'));
      await expect(page.locator(`main a[href="mailto:${settings.emails.privacy}"]`).first()).toBeVisible();
    });
  }
});

test.describe('FAQ accordion', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('opens with keyboard and keeps one item open at a time', async ({ page }) => {
    await page.goto(externalPath('en', '/how-it-works'));
    const items = page.locator('[data-faq] details');
    expect(await items.count()).toBeGreaterThan(2);

    await items.nth(0).locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(items.nth(0)).toHaveAttribute('open', '');

    await items.nth(1).locator('summary').click();
    await expect(items.nth(1)).toHaveAttribute('open', '');
    await expect(items.nth(0)).not.toHaveAttribute('open', '');
    await expect(items.nth(1).locator('summary + *')).toBeVisible();
  });
});

test.describe('about', () => {
  test('company details show the exact legal name; team is off by default', async ({ page }) => {
    await page.goto(externalPath('en', '/about'));
    await expect(page.locator('main dl')).toContainText(settings.legalName);
    await expect(page.locator('main a[href^="mailto:"]').first()).toBeVisible();
    if (!settings.features.teamSection) {
      await expect(page.locator('#about-team-title')).toHaveCount(0);
    }
  });
});

test.describe('how it works', () => {
  test('the money table is a real table with headers', async ({ page }) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(externalPath('es', '/how-it-works'));
      const table = page.getByRole('table');
      await expect(table).toHaveCount(1);
      await expect(table.getByRole('columnheader')).toHaveCount(3);
      await expect(table.getByRole('row')).toHaveCount(5);
    }
  });
});
