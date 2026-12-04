import { expect, test } from '@playwright/test';
import { allPaths } from './helpers';

const WIDTHS = [360, 390, 430, 768, 1024, 1280, 1440, 1920];

for (const width of WIDTHS) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    const offenders: string[] = [];
    for (const { path } of allPaths) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (overflow > 0) offenders.push(`${path} (+${overflow}px)`);
    }
    expect(offenders).toEqual([]);
  });
}
