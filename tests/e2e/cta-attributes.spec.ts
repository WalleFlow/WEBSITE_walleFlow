import { expect, test } from '@playwright/test';

// Every call-to-action toward the contact page carries the attributes the tracking layer
// reads to fire `cta_click` (see src/lib/tracking/cta.ts).

test('contact CTAs on Home carry data-cta-id and data-cta-location', async ({ page }) => {
  await page.goto('/');
  const links = page.locator(
    'header a[href*="contact"], main a[href*="contact"], header a[href*="contacto"], main a[href*="contacto"]',
  );
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i += 1) {
    const link = links.nth(i);
    await expect(link).toHaveAttribute('data-cta-id', /^[a-z0-9][a-z0-9_-]*$/);
    await expect(link).toHaveAttribute('data-cta-location', /^[a-z0-9][a-z0-9_-]*$/);
  }
});
