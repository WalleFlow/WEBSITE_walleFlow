import { test, type Page } from '@playwright/test';
import { pathnames, routing, type AppLocale } from '../src/lib/i18n/routing';

const OUT = 'test-results/shots';
const WIDTHS = [390, 1440] as const;
const HEIGHT: Record<number, number> = { 390: 844, 1440: 900 };

function externalPath(locale: AppLocale, key: keyof typeof pathnames): string {
  const path = pathnames[key][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

function slug(key: string): string {
  return key === '/' ? 'home' : key.slice(1).replaceAll('/', '_');
}

async function settle(page: Page) {
  // Full-page captures do not scroll, so sections with content-visibility: auto would stay unpainted.
  await page.addStyleTag({ content: '[data-defer]{content-visibility:visible!important}' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
}

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] ?? 900 } });

    for (const locale of routing.locales) {
      for (const key of Object.keys(pathnames) as (keyof typeof pathnames)[]) {
        test(`${locale} ${key}`, async ({ page }) => {
          await page.goto(externalPath(locale, key));
          await settle(page);
          await page.screenshot({ path: `${OUT}/${locale}-${slug(key)}-${width}.png`, fullPage: true });
        });
      }

      test(`${locale} 404`, async ({ page }) => {
        await page.goto(locale === 'en' ? '/missing-page' : '/es/pagina-inexistente');
        await settle(page);
        await page.screenshot({ path: `${OUT}/${locale}-404-${width}.png`, fullPage: true });
      });
    }
  });
}

test.describe('states', () => {
  for (const locale of routing.locales) {
    const home = locale === 'en' ? '/' : '/es';

    test(`${locale} mobile menu open (390)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(home);
      await settle(page);
      await page.getByRole('button', { name: locale === 'en' ? 'Open menu' : 'Abrir menú' }).click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${OUT}/${locale}-state-menu-open-390.png` });
    });

    test(`${locale} compact nav after scroll (1440)`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(locale === 'en' ? '/legal/privacy' : '/es/legal/privacidad');
      await settle(page);
      await page.mouse.move(720, 450);
      await page.evaluate(() => window.scrollTo(0, 220));
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}/${locale}-state-nav-compact-1440.png` });
    });

    test(`${locale} focus on first nav link (1440)`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(home);
      await settle(page);
      await page.keyboard.press('Tab'); // skip link
      await page.keyboard.press('Tab'); // logo
      await page.keyboard.press('Tab'); // first nav link
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${OUT}/${locale}-state-focus-1440.png` });
    });
  }
});

// Phase 3 · Home motion states and interactive pieces.
async function journeyAt(page: Page, progress: number) {
  await page.evaluate((p) => {
    const pin = document.querySelector<HTMLElement>('[data-journey-pin]')!;
    const top = pin.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + (pin.offsetHeight - window.innerHeight) * p);
  }, progress);
  await page.waitForTimeout(1100);
}

test.describe('home motion', () => {
  for (const locale of routing.locales) {
    const home = locale === 'en' ? '/' : '/es';

    for (const width of WIDTHS) {
      test(`${locale} hero after the load choreography (${width})`, async ({ page }) => {
        await page.setViewportSize({ width, height: HEIGHT[width] ?? 900 });
        await page.goto(home);
        await settle(page);
        await page.locator('[data-home][data-journey="on"]').waitFor({ timeout: 8000 });
        await page.screenshot({ path: `${OUT}/${locale}-state-hero-${width}.png` });
      });
    }

    test(`${locale} pinned journey steps and settled moment (1440)`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(home);
      await settle(page);
      await page.locator('[data-home][data-journey="on"]').waitFor({ timeout: 8000 });
      for (const [name, progress] of [
        ['step1', 0.12],
        ['step2', 0.45],
        ['step3', 0.7],
        ['settled', 0.92],
      ] as const) {
        await journeyAt(page, progress);
        await page.screenshot({ path: `${OUT}/${locale}-state-journey-${name}-1440.png` });
      }
    });

    test(`${locale} home with reduced motion (1440)`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.goto(home);
      await settle(page);
      await page.screenshot({ path: `${OUT}/${locale}-state-home-reduced-1440.png`, fullPage: true });
      await context.close();
    });

    test(`${locale} FAQ item open (390)`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(locale === 'en' ? '/how-it-works' : '/es/como-funciona');
      await settle(page);
      const item = page.locator('[data-faq] details').nth(1);
      await item.locator('summary').click();
      await page.waitForTimeout(700);
      await item.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -120));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${locale}-state-faq-open-390.png` });
    });
  }
});
