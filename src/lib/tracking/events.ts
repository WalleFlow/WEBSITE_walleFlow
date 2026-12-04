import type { ConsentCategory } from './config';

/*
 * Event layer map (docs/05 · Capa de eventos). One internal event → the name and parameters each
 * destination expects. Pure: the runtime (./track.ts) decides consent and delivery.
 */

export interface EventParamsMap {
  page_view: { page_path: string; page_location: string; page_title?: string };
  view_solution: { vertical: string };
  cta_click: { cta_id: string; location: string };
  form_start: { form_variant: string };
  generate_lead: {
    business_type: string;
    monthly_volume: string;
    locale: string;
    form_variant?: string;
    landing_slug?: string;
  };
  contact_click: { channel: string };
  schedule_click: { location?: string };
}

export type EventName = keyof EventParamsMap;
export type EventParams<E extends EventName> = EventParamsMap[E];

export const eventNames = [
  'page_view',
  'view_solution',
  'cta_click',
  'form_start',
  'generate_lead',
  'contact_click',
  'schedule_click',
] as const satisfies readonly EventName[];

/** Conversion events: also sent server-side (Meta CAPI / TikTok Events API) and deduplicated by event_id. */
export const conversionEvents: readonly EventName[] = ['generate_lead'];

export type Destination =
  'dataLayer' | 'ga4' | 'googleAds' | 'meta' | 'tiktok' | 'linkedin' | 'clarity';

export const destinationCategory: Record<Destination, ConsentCategory | 'any'> = {
  dataLayer: 'any',
  ga4: 'analytics',
  clarity: 'analytics',
  googleAds: 'marketing',
  meta: 'marketing',
  tiktok: 'marketing',
  linkedin: 'marketing',
};

export interface MappedCall {
  destination: Destination;
  /** Name in the destination's vocabulary. */
  name: string;
  params: Record<string, unknown>;
}

type Params = Record<string, unknown>;

/** GA4 recommended events and parameters. */
function ga4(event: EventName, p: Params): MappedCall | null {
  switch (event) {
    case 'page_view':
      return { destination: 'ga4', name: 'page_view', params: p };
    case 'view_solution':
      return {
        destination: 'ga4',
        name: 'view_item',
        params: {
          item_category: p.vertical,
          items: [{ item_id: p.vertical, item_name: p.vertical, item_category: p.vertical }],
        },
      };
    case 'cta_click':
      return {
        destination: 'ga4',
        name: 'select_content',
        params: { content_type: 'cta', content_id: p.cta_id, cta_location: p.location },
      };
    case 'form_start':
      return { destination: 'ga4', name: 'form_start', params: p };
    case 'generate_lead':
      return { destination: 'ga4', name: 'generate_lead', params: p };
    case 'contact_click':
      return { destination: 'ga4', name: 'contact', params: { method: p.channel } };
    case 'schedule_click':
      return { destination: 'ga4', name: 'schedule', params: p };
  }
}

function meta(event: EventName, p: Params): MappedCall | null {
  switch (event) {
    case 'page_view':
      return { destination: 'meta', name: 'PageView', params: {} };
    case 'view_solution':
      return {
        destination: 'meta',
        name: 'ViewContent',
        params: { content_category: p.vertical, content_name: p.vertical },
      };
    case 'generate_lead':
      return { destination: 'meta', name: 'Lead', params: { content_category: p.business_type } };
    case 'contact_click':
      return { destination: 'meta', name: 'Contact', params: { content_name: p.channel } };
    case 'schedule_click':
      return { destination: 'meta', name: 'Schedule', params: {} };
    default:
      return null;
  }
}

function tiktok(event: EventName, p: Params): MappedCall | null {
  switch (event) {
    case 'page_view':
      return { destination: 'tiktok', name: 'Pageview', params: {} };
    case 'view_solution':
      return {
        destination: 'tiktok',
        name: 'ViewContent',
        params: { content_category: p.vertical },
      };
    case 'cta_click':
      return { destination: 'tiktok', name: 'ClickButton', params: { content_name: p.cta_id } };
    case 'generate_lead':
      return {
        destination: 'tiktok',
        name: 'SubmitForm',
        params: { content_category: p.business_type },
      };
    case 'contact_click':
      return { destination: 'tiktok', name: 'Contact', params: { content_name: p.channel } };
    default:
      return null;
  }
}

/** Google Ads: the lead conversion only (needs the conversion label). */
function googleAds(event: EventName): MappedCall | null {
  return event === 'generate_lead'
    ? { destination: 'googleAds', name: 'conversion', params: {} }
    : null;
}

/**
 * LinkedIn: the Insight Tag records page views by itself. A lead conversion needs a conversion ID
 * that the settings do not have yet, so no call is mapped (see docs/DECISIONS.md).
 */
function linkedin(): MappedCall | null {
  return null;
}

/** Clarity custom events (smart events), page views are automatic. */
function clarity(event: EventName): MappedCall | null {
  return event === 'page_view' ? null : { destination: 'clarity', name: event, params: {} };
}

export interface MapOptions {
  /** GTM active: everything goes to dataLayer only (tags are configured in GTM). */
  gtm: boolean;
  /** Direct destinations available (active ID and not replaced by GTM). */
  direct: Partial<Record<Exclude<Destination, 'dataLayer'>, boolean>>;
}

/** Every call one internal event produces with the given destinations (consent not applied). */
export function mapEvent<E extends EventName>(
  event: E,
  params: EventParams<E>,
  options: MapOptions,
): MappedCall[] {
  const p = params as Params;
  if (options.gtm) return [{ destination: 'dataLayer', name: event, params: p }];
  const calls: (MappedCall | null)[] = [];
  if (options.direct.ga4) calls.push(ga4(event, p));
  if (options.direct.googleAds) calls.push(googleAds(event));
  if (options.direct.meta) calls.push(meta(event, p));
  if (options.direct.tiktok) calls.push(tiktok(event, p));
  if (options.direct.linkedin) calls.push(linkedin());
  if (options.direct.clarity) calls.push(clarity(event));
  return calls.filter((call): call is MappedCall => call !== null);
}

/** Values allowed in `data-cta-id` / `data-cta-location` and in event parameters from the DOM. */
export function safeToken(value: string | undefined | null, max = 64): string | null {
  const text = value?.trim().toLowerCase();
  return text && /^[a-z0-9][a-z0-9_-]*$/.test(text) ? text.slice(0, max) : null;
}
