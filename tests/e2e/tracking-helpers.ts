import { expect, type BrowserContext, type Page, type Request } from '@playwright/test';
import en from '../../src/messages/en/consent.json' with { type: 'json' };
import es from '../../src/messages/es/consent.json' with { type: 'json' };

/*
 * Consent / tracking e2e helpers. Fake IDs for every integration are injected through the
 * test-only override (D-081): cookie `walle_test_tracking`, honoured only by a build made with
 * NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1 outside production. Every third-party request is answered
 * locally with an empty script (nothing leaves the machine) and recorded.
 */

export const consentMessages = { en, es } as const;

export const FAKE_TRACKING = {
  testMode: false,
  consentMode: 'opt-in',
  usPrivacyChoices: false,
  gtm: { id: '', enabled: false },
  ga4: { id: 'G-E2ETEST01', enabled: true },
  googleAds: { id: 'AW-123456789', conversionLabel: 'e2eLabel', enabled: true },
  metaPixel: { id: '123456789012345', enabled: true },
  tiktok: { id: 'CE2ETEST0123456', enabled: true },
  linkedin: { id: '1234567', enabled: true },
  clarity: { id: 'e2etest01', enabled: true },
} as const;

export type TrackingOverride = Record<string, unknown>;

/** Hosts of each fake integration (what a loaded script requests). */
export const HOSTS = {
  google: 'www.googletagmanager.com',
  meta: 'connect.facebook.net',
  tiktok: 'analytics.tiktok.com',
  linkedin: 'snap.licdn.com',
  clarity: 'www.clarity.ms',
} as const;

/** Cookies a visitor may hold before choosing (necessary ones and the test switch). */
export const NECESSARY_COOKIES = new Set(['NEXT_LOCALE', 'walle_test_tracking', 'walle_geo']);

export async function setTrackingOverride(
  context: BrowserContext,
  baseURL: string,
  override: TrackingOverride = {},
) {
  const value = encodeURIComponent(JSON.stringify({ ...FAKE_TRACKING, ...override }));
  await context.addCookies([{ name: 'walle_test_tracking', value, url: baseURL }]);
}

function isLocal(url: string): boolean {
  const { hostname } = new URL(url);
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/** Fulfils every third-party request with an empty script and returns the recorded URLs. */
export async function interceptThirdParty(page: Page): Promise<string[]> {
  const seen: string[] = [];
  page.on('request', (request: Request) => {
    const url = request.url();
    if (url.startsWith('http') && !isLocal(url)) seen.push(url);
  });
  await page.route(
    (url) => url.protocol.startsWith('http') && !isLocal(url.href),
    (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  return seen;
}

export function hostsOf(urls: readonly string[]): Set<string> {
  return new Set(urls.map((url) => new URL(url).hostname));
}

/** Skips the suite when the server was not built with the test override flag. */
export async function requireOverrides(page: Page, baseURL: string) {
  await setTrackingOverride(page.context(), baseURL);
  const response = await page.request.get('/', {
    headers: { cookie: `walle_test_tracking=${encodeURIComponent(JSON.stringify(FAKE_TRACKING))}` },
  });
  const headers = response.headers();
  const csp =
    headers['content-security-policy'] ?? headers['content-security-policy-report-only'] ?? '';
  return csp.includes(HOSTS.meta);
}

export async function emulateGpc(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
      configurable: true,
      get: () => true,
    });
  });
  await page.setExtraHTTPHeaders({ 'Sec-GPC': '1' });
}

export function banner(page: Page) {
  return page.getByTestId('consent-banner');
}

export function preferences(page: Page) {
  return page.getByTestId('consent-preferences');
}

export async function nonNecessaryCookies(context: BrowserContext): Promise<string[]> {
  return (await context.cookies())
    .map((cookie) => cookie.name)
    .filter((name) => !NECESSARY_COOKIES.has(name));
}

export async function consentCookie(context: BrowserContext) {
  const cookie = (await context.cookies()).find((item) => item.name === 'walle_consent');
  if (!cookie) return null;
  return JSON.parse(decodeURIComponent(cookie.value)) as {
    v: string;
    analytics: boolean;
    marketing: boolean;
    ts: number;
  };
}

/** Collects `[walle:track]` debug lines: [eventName, payload]. */
export function captureDebugEvents(page: Page): [string, Record<string, unknown>][] {
  const events: [string, Record<string, unknown>][] = [];
  page.on('console', async (message) => {
    if (!message.text().startsWith('[walle:track]')) return;
    const args = message.args();
    const name = (await args[1]?.jsonValue().catch(() => null)) as string | null;
    const payload = (await args[2]?.jsonValue().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (name && payload) events.push([name, payload]);
  });
  return events;
}

export async function waitForBanner(page: Page) {
  await expect(banner(page)).toBeVisible({ timeout: 15_000 });
}
