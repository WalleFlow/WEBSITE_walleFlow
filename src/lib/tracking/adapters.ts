import type { ActiveIds } from './config';
import type { ConsentChoice } from './consent';

/*
 * Vendor adapters (client only). Each one: a queue stub identical in behaviour to the vendor's
 * official snippet (written in TypeScript, so there are no inline scripts for the CSP), the script
 * loader and the consent signals. Nothing here runs before `applyConsent` is called with a choice
 * that allows the category, so no request reaches a third party without consent.
 */

type Command = (...args: unknown[]) => void;

interface TtqQueue extends Array<unknown> {
  methods: string[];
  setAndDefer: (target: Record<string, unknown>, method: string) => void;
  instance: (id: string) => unknown;
  load: (id: string, options?: Record<string, unknown>) => void;
  _i?: Record<string, unknown[] & { _u?: string }>;
  _t?: Record<string, number>;
  _o?: Record<string, unknown>;
  [method: string]: unknown;
}

interface ClarityFn {
  (...args: unknown[]): void;
  q?: unknown[];
}

interface FbqFn {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: FbqFn;
  loaded: boolean;
  version: string;
}

interface LintrkFn {
  (action: string, data?: unknown): void;
  q: unknown[];
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Command;
    fbq?: FbqFn;
    _fbq?: FbqFn;
    ttq?: TtqQueue;
    TiktokAnalyticsObject?: string;
    lintrk?: LintrkFn;
    _linkedin_partner_id?: string;
    _linkedin_data_partner_ids?: string[];
    clarity?: ClarityFn;
  }
}

/** Third-party script URLs (also used by the CSP table and the e2e tests). */
export const scriptUrls = {
  gtm: (id: string) => `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`,
  gtag: (id: string) => `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
  meta: () => 'https://connect.facebook.net/en_US/fbevents.js',
  tiktok: 'https://analytics.tiktok.com/i18n/pixel/events.js',
  linkedin: () => 'https://snap.licdn.com/li.lms-analytics/insight.min.js',
  clarity: (id: string) => `https://www.clarity.ms/tag/${encodeURIComponent(id)}`,
} as const;

/**
 * The page's CSP nonce (D-130). Browsers hide the attribute value but keep the `nonce` property.
 * Loaders created here are already trusted through 'strict-dynamic'; the nonce is passed on so
 * GTM can hand it to the Custom HTML tags it injects.
 */
function pageNonce(): string {
  return document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce ?? '';
}

function loadScript(src: string, id: string): void {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  const nonce = pageNonce();
  if (nonce) script.nonce = nonce;
  script.id = id;
  script.async = true;
  script.src = src;
  script.dataset.walleTracking = '';
  document.head.appendChild(script);
}

/* ---------------------------------------------- Google (gtag / GTM / Consent Mode v2) ---------- */

function ensureGtag(): Command {
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    // gtag.js only processes `arguments` objects, exactly like the official snippet.
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
  return window.gtag;
}

let consentDefaultSet = false;

/** Consent Mode v2: everything denied by default, set before any Google tag (docs/05). */
function googleConsentDefault(): void {
  if (consentDefaultSet) return;
  consentDefaultSet = true;
  ensureGtag()('consent', 'default', {
    ad_storage: 'denied',
    analytics_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500,
  });
}

function googleConsentState(choice: ConsentChoice) {
  const ads = choice.marketing ? 'granted' : 'denied';
  return {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: choice.analytics ? 'granted' : 'denied',
  };
}

const gtagConfigured = new Set<string>();
let gtagLoaded = false;
let gtmLoaded = false;

/* --------------------------------------------------------------------------- Meta ------------- */

function ensureFbq(): FbqFn {
  if (window.fbq) return window.fbq;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as FbqFn;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = window._fbq ?? fbq;
  return fbq;
}

/* --------------------------------------------------------------------------- TikTok ----------- */

function ensureTtq(): TtqQueue {
  if (window.ttq) return window.ttq;
  const name = 'ttq';
  window.TiktokAnalyticsObject = name;
  const ttq = [] as unknown as TtqQueue;
  ttq.methods = [
    'page',
    'track',
    'identify',
    'instances',
    'debug',
    'on',
    'off',
    'once',
    'ready',
    'alias',
    'group',
    'enableCookie',
    'disableCookie',
    'holdConsent',
    'revokeConsent',
    'grantConsent',
  ];
  ttq.setAndDefer = (target, method) => {
    target[method] = (...args: unknown[]) => {
      (target as unknown as unknown[]).push([method, ...args]);
    };
  };
  for (const method of ttq.methods)
    ttq.setAndDefer(ttq as unknown as Record<string, unknown>, method);
  ttq.instance = (id: string) => {
    const instance = ttq._i?.[id] ?? [];
    for (const method of ttq.methods)
      ttq.setAndDefer(instance as unknown as Record<string, unknown>, method);
    return instance;
  };
  ttq.load = (id: string, options?: Record<string, unknown>) => {
    ttq._i = ttq._i ?? {};
    const queue = [] as unknown[] & { _u?: string };
    queue._u = scriptUrls.tiktok;
    ttq._i[id] = queue;
    ttq._t = ttq._t ?? {};
    ttq._t[id] = Date.now();
    ttq._o = ttq._o ?? {};
    ttq._o[id] = options ?? {};
    loadScript(`${scriptUrls.tiktok}?sdkid=${encodeURIComponent(id)}&lib=${name}`, 'walle-tiktok');
  };
  window.ttq = ttq;
  return ttq;
}

function ttqCall(method: string, ...args: unknown[]): void {
  const fn = window.ttq?.[method];
  if (typeof fn === 'function') (fn as Command).apply(window.ttq, args);
}

/* --------------------------------------------------------------------------- Clarity ---------- */

function ensureClarity(): ClarityFn {
  if (window.clarity) return window.clarity;
  const clarity: ClarityFn = function (...args: unknown[]) {
    (clarity.q = clarity.q ?? []).push(args);
  };
  window.clarity = clarity;
  return clarity;
}

function clarityConsent(choice: ConsentChoice): void {
  // Clarity consent API v2.
  window.clarity?.('consentv2', {
    ad_Storage: choice.marketing ? 'granted' : 'denied',
    analytics_Storage: choice.analytics ? 'granted' : 'denied',
  });
}

/* --------------------------------------------------------------------------- State ------------ */

const loaded = new Set<string>();

/** Integrations whose script has been requested in this document. */
export function loadedIntegrations(): string[] {
  return [...loaded];
}

/**
 * Loads what the choice allows and updates the consent signals of what is already loaded.
 * `ids` are the directly injected integrations (only GTM when GTM is active). Idempotent:
 * safe to call on every consent change and from every layout.
 */
export function applyConsent(ids: ActiveIds, choice: ConsentChoice): void {
  const anyConsent = choice.analytics || choice.marketing;
  const google = ids.gtm || (ids.ga4 && choice.analytics) || (ids.googleAds && choice.marketing);

  // Google family: Consent Mode default (denied) first, then the update, then the tags.
  if (google || consentDefaultSet) {
    googleConsentDefault();
    ensureGtag()('consent', 'update', googleConsentState(choice));
  }

  if (ids.gtm && anyConsent && !gtmLoaded) {
    gtmLoaded = true;
    window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript(scriptUrls.gtm(ids.gtm), 'walle-gtm');
    loaded.add('gtm');
  }
  if (ids.gtm) {
    // Lets GTM triggers gate non-Google tags on the visitor's choice.
    window.dataLayer?.push({
      event: 'walle_consent',
      walle_consent_analytics: choice.analytics,
      walle_consent_marketing: choice.marketing,
    });
  }

  if (!ids.gtm) {
    const gtagTargets: string[] = [];
    if (ids.ga4 && choice.analytics) gtagTargets.push(ids.ga4);
    if (ids.googleAds && choice.marketing) gtagTargets.push(ids.googleAds);
    if (gtagTargets.length > 0) {
      const gtag = ensureGtag();
      if (!gtagLoaded) {
        gtagLoaded = true;
        gtag('js', new Date());
        loadScript(scriptUrls.gtag(gtagTargets[0] ?? ''), 'walle-gtag');
      }
      for (const target of gtagTargets) {
        if (gtagConfigured.has(target)) continue;
        gtagConfigured.add(target);
        // Page views are sent by the event layer (also on client-side navigations).
        gtag('config', target, { send_page_view: false });
        loaded.add(target === ids.ga4 ? 'ga4' : 'googleAds');
      }
    }

    if (ids.metaPixel) {
      if (choice.marketing) {
        const fbq = ensureFbq();
        if (!loaded.has('metaPixel')) {
          fbq('consent', 'grant');
          fbq('init', ids.metaPixel);
          loadScript(scriptUrls.meta(), 'walle-meta');
          loaded.add('metaPixel');
        } else fbq('consent', 'grant');
      } else if (window.fbq) window.fbq('consent', 'revoke');
    }

    if (ids.tiktok) {
      if (choice.marketing) {
        if (!loaded.has('tiktok')) {
          const ttq = ensureTtq();
          ttqCall('holdConsent');
          ttq.load(ids.tiktok);
          loaded.add('tiktok');
        }
        ttqCall('grantConsent');
      } else if (window.ttq) ttqCall('revokeConsent');
    }

    if (ids.linkedin && choice.marketing && !loaded.has('linkedin')) {
      window._linkedin_partner_id = ids.linkedin;
      window._linkedin_data_partner_ids = [
        ...(window._linkedin_data_partner_ids ?? []),
        ids.linkedin,
      ];
      if (!window.lintrk) {
        const lintrk = ((action: string, data?: unknown) => {
          lintrk.q.push([action, data]);
        }) as LintrkFn;
        lintrk.q = [];
        window.lintrk = lintrk;
      }
      loadScript(scriptUrls.linkedin(), 'walle-linkedin');
      loaded.add('linkedin');
    }

    if (ids.clarity) {
      if (choice.analytics) {
        if (!loaded.has('clarity')) {
          ensureClarity();
          loadScript(scriptUrls.clarity(ids.clarity), 'walle-clarity');
          loaded.add('clarity');
        }
        clarityConsent(choice);
      } else if (window.clarity) {
        clarityConsent(choice);
        window.clarity('consent', false);
      }
    }
  }
}

/* --------------------------------------------------------------------------- Delivery --------- */

export function sendGtag(name: string, params: Record<string, unknown>, sendTo?: string): void {
  const payload = sendTo ? { ...params, send_to: sendTo } : params;
  window.gtag?.('event', name, payload);
}

export function setGoogleUserData(userData: Record<string, string>): void {
  window.gtag?.('set', 'user_data', userData);
}

export function pushDataLayer(entry: Record<string, unknown>): void {
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(entry);
}

export function sendFbq(name: string, params: Record<string, unknown>, eventId: string): void {
  window.fbq?.('track', name, params, { eventID: eventId });
}

export function sendTtq(name: string, params: Record<string, unknown>, eventId: string): void {
  if (name === 'Pageview') ttqCall('page');
  else ttqCall('track', name, params, { event_id: eventId });
}

export function sendClarity(name: string): void {
  window.clarity?.('event', name);
}

/* --------------------------------------------------------------------------- Revocation ------- */

/** First-party cookies the measurement tags set on this site (removed when consent is withdrawn). */
const vendorCookiePatterns: Record<'analytics' | 'marketing', RegExp[]> = {
  analytics: [/^_ga($|_)/, /^_gid$/, /^_clck$/, /^_clsk$/, /^walle_attr$/],
  marketing: [
    /^_gcl_/,
    /^_fbp$/,
    /^_fbc$/,
    /^_ttp$/,
    /^_tt_enable_cookie$/,
    /^li_fat_id$/,
    /^li_sugr$/,
  ],
};

/** Deletes the first-party measurement cookies of the categories no longer allowed. */
export function clearDeniedCookies(choice: ConsentChoice): void {
  const patterns = [
    ...(choice.analytics ? [] : vendorCookiePatterns.analytics),
    ...(choice.marketing ? [] : vendorCookiePatterns.marketing),
  ];
  // walle_attr is allowed with either category.
  const keepAttr = choice.analytics || choice.marketing;
  if (patterns.length === 0) return;
  const host = window.location.hostname;
  const parts = host.split('.');
  const domains = [
    '',
    host,
    ...parts.slice(1).map((_, index) => `.${parts.slice(index + 1).join('.')}`),
  ].filter((domain) => domain === '' || domain.split('.').filter(Boolean).length >= 2);
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=')[0]?.trim();
    if (!name || !patterns.some((pattern) => pattern.test(name))) continue;
    if (name === 'walle_attr' && keepAttr) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ''}`;
    }
  }
}
