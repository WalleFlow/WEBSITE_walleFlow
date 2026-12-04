import { test, type Page } from '@playwright/test';
import { pathnames, routing, type AppLocale } from '../src/lib/i18n/routing';

const OUT = process.env.SHOTS_OUT ?? 'test-results/shots-p8';
const ALL_WIDTHS = [360, 390, 430, 768, 1024, 1280, 1440, 1920] as const;
const HEIGHT: Record<number, number> = {
  360: 800,
  390: 844,
  430: 932,
  768: 1024,
  1024: 768,
  1280: 800,
  1440: 900,
  1920: 1080,
};
const WIDTHS = process.env.SHOTS_WIDTHS
  ? ALL_WIDTHS.filter((w) => process.env.SHOTS_WIDTHS!.split(',').includes(String(w)))
  : ALL_WIDTHS;
const ROUTES = process.env.SHOTS_ROUTES?.split(',');

type Key = keyof typeof pathnames | '404';

function externalPath(locale: AppLocale, key: Key): string {
  if (key === '404') return locale === 'en' ? '/missing-page' : '/es/pagina-inexistente';
  const path = pathnames[key][locale];
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}

function slug(key: string): string {
  return key === '/' ? 'home' : key.replace(/^\//, '').replaceAll('/', '_');
}

async function settle(page: Page) {
  // Full-page captures do not scroll: paint content-visibility sections, hide the consent banner
  // (it is reviewed in its own suite) and wait for the fonts.
  await page.addStyleTag({
    content:
      '[data-defer]{content-visibility:visible!important}[data-testid="consent-banner"]{display:none!important}',
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  // The Home's background is a fixed layer that follows the scroll; a full-page capture would
  // paint the whole page in the first section's colour. Show each section on its own surface.
  await page.evaluate(() => {
    // The Statement reveals on scroll; a capture never scrolls to it.
    document.querySelector('[data-reveal="pending"]')?.setAttribute('data-reveal', 'done');
    const root = document.querySelector<HTMLElement>('[data-home][data-blend]');
    if (!root) return;
    delete root.dataset.blend;
    root.querySelectorAll<HTMLElement>('[data-home-section]').forEach((section) => {
      section.dataset.surface = section.dataset.surfaceBase ?? 'forest';
    });
  });
}

const keys: Key[] = [...(Object.keys(pathnames) as (keyof typeof pathnames)[]), '404'];

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: HEIGHT[width] ?? 900 } });
    for (const locale of routing.locales) {
      for (const key of keys) {
        if (ROUTES && !ROUTES.includes(slug(key))) continue;
        test(`${locale} ${key}`, async ({ page }) => {
          await page.goto(externalPath(locale, key));
          if (key === '404') await page.locator('h1').waitFor();
          await settle(page);
          await page.screenshot({
            path: `${OUT}/${locale}-${slug(key)}-${width}.png`,
            fullPage: true,
          });
        });
      }
    }
  });
}
