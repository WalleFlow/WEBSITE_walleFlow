import { expect, test } from '@playwright/test';
import {
  banner,
  captureDebugEvents,
  consentMessages,
  interceptThirdParty,
  requireOverrides,
  setTrackingOverride,
  waitForBanner,
} from './tracking-helpers';

/*
 * Debug mode (Admin → Medición → test mode): events are logged with their event_id and nothing is
 * sent. Events fired before the choice wait in the buffer and flush after "Accept all".
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

test.beforeEach(async ({ page, baseURL }) => {
  test.skip(!(await requireOverrides(page, baseURL ?? '')), 'server built without test overrides');
});

test('debug mode logs page_view, view_solution and contact clicks with event_id; sends nothing', async ({
  page,
  context,
  baseURL,
}) => {
  await setTrackingOverride(context, baseURL ?? '', { testMode: true });
  const thirdParty = await interceptThirdParty(page);
  const trackCalls: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/track')) trackCalls.push(request.url());
  });
  const events = captureDebugEvents(page);

  await page.goto('/solutions/rentals');
  await waitForBanner(page);
  // Buffered until the visitor decides.
  await page.waitForTimeout(500);
  expect(events).toEqual([]);
  await banner(page).getByRole('button', { name: consentMessages.en.banner.acceptAll }).click();

  await expect
    .poll(() => events.map(([name]) => name))
    .toEqual(expect.arrayContaining(['page_view', 'view_solution']));
  const view = events.find(([name]) => name === 'view_solution')?.[1];
  expect(view).toMatchObject({ vertical: 'rentals' });
  for (const [, payload] of events) expect(String(payload.event_id)).toMatch(UUID);

  // A contact channel link on /contact → contact_click.
  await page.goto('/contact');
  const email = page.locator('[data-contact-channel="email"]').first();
  await email.evaluate((node) => node.addEventListener('click', (event) => event.preventDefault()));
  await email.click();
  await expect.poll(() => events.some(([name]) => name === 'contact_click')).toBe(true);
  expect(events.find(([name]) => name === 'contact_click')?.[1]).toMatchObject({
    channel: 'email',
  });

  // A first focus in the lead form → form_start, once.
  await page.locator('form[data-lead-ready] input').first().focus();
  await page.locator('form[data-lead-ready] input').nth(1).focus();
  await expect.poll(() => events.filter(([name]) => name === 'form_start').length).toBe(1);

  // Debug mode: no script injected, no request to any vendor, no /api/track.
  expect(await page.locator('script[data-walle-tracking]').count()).toBe(0);
  expect(thirdParty).toEqual([]);
  expect(trackCalls).toEqual([]);
});

test('page views are sent on client-side navigation too', async ({ page, context, baseURL }) => {
  await setTrackingOverride(context, baseURL ?? '', { testMode: true });
  await interceptThirdParty(page);
  const events = captureDebugEvents(page);
  await page.goto('/');
  await waitForBanner(page);
  await banner(page).getByRole('button', { name: consentMessages.en.banner.acceptAll }).click();
  await expect.poll(() => events.filter(([name]) => name === 'page_view').length).toBe(1);
  await page.locator('footer a[href="/security"]').click();
  await page.waitForURL('**/security');
  await expect.poll(() => events.filter(([name]) => name === 'page_view').length).toBe(2);
  expect(events.filter(([name]) => name === 'page_view')[1]?.[1]).toMatchObject({
    page_path: '/security',
  });
});
