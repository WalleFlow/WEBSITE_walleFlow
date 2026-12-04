import { expect, test, type Page } from '@playwright/test';

// Phase 8 · full keyboard walk: skip link first, every stop visible with a focus ring
// (docs/02: 2px outline, offset 3px), the language switch reachable, no trap outside modals.

interface Stop {
  label: string;
  tag: string;
  visible: boolean;
  ring: boolean;
  hreflang: string | null;
}

async function walk(page: Page, max = 160): Promise<Stop[]> {
  const stops: Stop[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const ring =
        (style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) >= 2) ||
        (style.boxShadow !== 'none' && style.boxShadow !== '');
      const path: string[] = [];
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        path.unshift(`${n.tagName}:${Array.from(n.parentElement?.children ?? []).indexOf(n)}`);
      }
      return {
        key: path.join('/'),
        label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40),
        tag: el.tagName.toLowerCase(),
        visible: box.width > 0 && box.height > 0 && style.visibility !== 'hidden',
        ring,
        hreflang: el.getAttribute('hreflang'),
      };
    });
    if (!stop) break; // wrapped to the browser chrome: no trap
    if (seen.has(stop.key)) break;
    seen.add(stop.key);
    const { label, tag, visible, ring, hreflang } = stop;
    stops.push({ label, tag, visible, ring, hreflang });
  }
  return stops;
}

const routes = [
  { name: 'home', path: '/' },
  { name: 'home-es', path: '/es' },
  { name: 'contact', path: '/contact' },
  { name: 'legal', path: '/legal/privacy' },
];

for (const width of [390, 1440]) {
  for (const route of routes) {
    test(`${route.name} at ${width}: tab walk`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(route.path);
      await page.evaluate(() => document.fonts.ready);
      const stops = await walk(page);
      // Skip link first.
      expect(stops[0]?.tag).toBe('a');
      expect(stops[0]?.label.toLowerCase()).toMatch(/skip|saltar/);
      // Every stop is visible and shows a ring.
      const bad = stops.filter((s) => !s.visible || !s.ring).map((s) => `${s.tag} "${s.label}"`);
      expect(bad).toEqual([]);
      // The language switch is in the walk (inside the menu on phones: the trigger is reachable).
      if (width === 1440) expect(stops.some((s) => s.hreflang)).toBe(true);
      // The walk reaches the footer (no trap before the end of the page).
      expect(stops.length).toBeGreaterThan(15);
      test.info().annotations.push({ type: 'stops', description: String(stops.length) });
    });
  }
}

test('skip link moves focus to main', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/legal/privacy');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  const inMain = await page.evaluate(
    () => !!document.activeElement?.closest('main') || document.activeElement?.tagName === 'MAIN',
  );
  expect(inMain).toBe(true);
});
