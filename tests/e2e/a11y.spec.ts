import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { allPaths } from './helpers';

for (const width of [390, 1440]) {
  test.describe(`axe at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const { path } of allPaths) {
      test(`${path} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        // Looping scenes cross-fade their labels: freeze them on a settled frame with the site's own
        // pause switch (MotionToggle, motion.css) so axe never samples a label halfway through a fade.
        await page.waitForTimeout(1500);
        await page.evaluate(() => {
          document.documentElement.dataset.motion = 'paused';
        });
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const summary = results.violations.map(
          (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
        );
        expect(summary).toEqual([]);
      });
    }
  });
}
