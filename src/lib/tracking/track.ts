import {
  applyConsent,
  clearDeniedCookies,
  pushDataLayer,
  sendClarity,
  sendFbq,
  sendGtag,
  sendTtq,
  setGoogleUserData,
} from './adapters';
import { directIntegrations, type TrackingConfig } from './config';
import { allows, DENIED, type ConsentChoice } from './consent';
import { hashedUserData, takeLeadIdentifiers } from './enhanced';
import {
  destinationCategory,
  mapEvent,
  type EventName,
  type EventParams,
  type MappedCall,
} from './events';

/*
 * Client event layer (docs/05 · Capa de eventos). `track(event, params)` gives every event an
 * `event_id` (UUID), and:
 *   - before the visitor decides (opt-in mode): buffers the events of the current page and
 *     delivers the allowed ones once a choice is made (so the first page view is not lost);
 *   - after: sends each destination only what its consent category allows;
 *   - in test mode (`settings.tracking.testMode`): prints `[walle:track]` lines with the
 *     event_id and destinations instead of sending anything.
 * `generate_lead` also goes to /api/track (Meta CAPI / TikTok Events API, same event_id) when
 * marketing is allowed. Google enhanced conversions use identifiers hashed here, in the browser,
 * from what the visitor typed (`enhanced.ts`); the server never returns them (SA-010).
 */

interface QueuedEvent {
  name: EventName;
  params: Record<string, unknown>;
  eventId: string;
}

interface RuntimeState {
  config: TrackingConfig | null;
  choice: ConsentChoice;
  decided: boolean;
  queue: QueuedEvent[];
}

const state: RuntimeState = { config: null, choice: DENIED, decided: false, queue: [] };
const MAX_QUEUE = 30;
const SERVER_TIMEOUT_MS = 1500;
const FIRED_LEADS_KEY = 'walle_fired_leads';

export function newEventId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

/** Configures the runtime (TrackingScripts). Safe to call again from another layout. */
export function configureTracking(config: TrackingConfig): void {
  state.config = config;
}

/** Applies a consent decision: loads/updates the tags, flushes or drops the buffered events. */
export function setConsent(choice: ConsentChoice, decided: boolean): void {
  const previous = state.choice;
  state.choice = choice;
  state.decided = decided;
  const config = state.config;
  if (!config || !decided) return;
  if ((previous.analytics && !choice.analytics) || (previous.marketing && !choice.marketing)) {
    clearDeniedCookies(choice);
  }
  // Debug mode (Admin → Medición → test mode) logs events and loads nothing (D-087).
  if (!config.debug) applyConsent(directIntegrations(config.ids), choice);
  const pending = state.queue.splice(0);
  for (const event of pending) deliver(event);
}

export function trackingState(): Readonly<RuntimeState> {
  return state;
}

/** Sends (or buffers) one event and returns its event_id. */
export function track<E extends EventName>(
  name: E,
  params: EventParams<E>,
  eventId = newEventId(),
): string {
  const event: QueuedEvent = { name, params: params as Record<string, unknown>, eventId };
  if (!state.config || !state.decided) {
    if (state.queue.length < MAX_QUEUE) state.queue.push(event);
    return eventId;
  }
  deliver(event);
  return eventId;
}

function debugLog(event: QueuedEvent, calls: MappedCall[], note?: string): void {
  console.info('[walle:track]', event.name, {
    event_id: event.eventId,
    ...event.params,
    destinations: calls.map((call) => `${call.destination}:${call.name}`),
    ...(note ? { note } : {}),
  });
}

function allowedCalls(event: QueuedEvent, config: TrackingConfig): MappedCall[] {
  const ids = config.ids;
  const calls = mapEvent(event.name, event.params as EventParams<typeof event.name>, {
    gtm: Boolean(ids.gtm),
    direct: {
      ga4: Boolean(ids.ga4),
      googleAds: Boolean(ids.googleAds && config.adsConversionLabel),
      meta: Boolean(ids.metaPixel),
      tiktok: Boolean(ids.tiktok),
      linkedin: Boolean(ids.linkedin),
      clarity: Boolean(ids.clarity),
    },
  });
  return calls.filter((call) => allows(state.choice, destinationCategory[call.destination]));
}

function deliver(event: QueuedEvent): void {
  const config = state.config;
  if (!config) return;
  if (event.name === 'generate_lead' && !markLeadFired(event.eventId)) return;
  const calls = allowedCalls(event, config);
  const server = event.name === 'generate_lead' && state.choice.marketing && needsServer(config);
  // Taken (and dropped) for every lead event, so the typed values never outlive their event.
  const identifiers = event.name === 'generate_lead' ? takeLeadIdentifiers(event.eventId) : null;

  if (config.debug) {
    debugLog(event, calls, server ? 'server: /api/track (skipped in test mode)' : undefined);
    return;
  }
  if (calls.length === 0 && !server) return;

  // Google Ads (direct or via GTM) waits for the hashed user data (enhanced conversions), which
  // is computed locally and only with marketing consent.
  const waitsForUserData =
    event.name === 'generate_lead' &&
    state.choice.marketing &&
    Boolean(config.ids.googleAds || config.ids.gtm) &&
    identifiers !== null;
  const immediate = waitsForUserData
    ? calls.filter((call) => call.destination !== 'googleAds' && call.destination !== 'dataLayer')
    : calls;
  for (const call of immediate) send(call, event, config);

  if (server) void sendServerEvent(event);
  if (!waitsForUserData) return;
  void hashedUserData(identifiers).then((hashed) => {
    const userData = Object.keys(hashed).length > 0 ? hashed : null;
    if (userData && config.ids.googleAds && !config.ids.gtm) setGoogleUserData(userData);
    for (const call of calls) {
      if (call.destination === 'googleAds') send(call, event, config);
      if (call.destination === 'dataLayer') send(call, event, config, userData);
    }
  });
}

function needsServer(config: TrackingConfig): boolean {
  const ids = config.ids;
  return Boolean(ids.metaPixel || ids.tiktok || ids.googleAds || ids.gtm);
}

function send(
  call: MappedCall,
  event: QueuedEvent,
  config: TrackingConfig,
  userData?: Record<string, string> | null,
): void {
  switch (call.destination) {
    case 'dataLayer':
      pushDataLayer({
        event: call.name,
        event_id: event.eventId,
        ...call.params,
        ...(userData ? { user_data: userData } : {}),
      });
      return;
    case 'ga4':
      sendGtag(call.name, { ...call.params, event_id: event.eventId }, config.ids.ga4);
      return;
    case 'googleAds':
      if (config.ids.googleAds && config.adsConversionLabel) {
        sendGtag(
          'conversion',
          { transaction_id: event.eventId },
          `${config.ids.googleAds}/${config.adsConversionLabel}`,
        );
      }
      return;
    case 'meta':
      sendFbq(call.name, call.params, event.eventId);
      return;
    case 'tiktok':
      sendTtq(call.name, call.params, event.eventId);
      return;
    case 'clarity':
      sendClarity(call.name);
      return;
    case 'linkedin':
      return;
  }
}

/** Single fire per event_id for the whole tab session (reloads, double dispatch, layouts). */
function markLeadFired(eventId: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(FIRED_LEADS_KEY);
    const fired: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    if (fired.includes(eventId)) return false;
    fired.push(eventId);
    window.sessionStorage.setItem(FIRED_LEADS_KEY, JSON.stringify(fired.slice(-20)));
    return true;
  } catch {
    return true;
  }
}

/**
 * Server-side conversion (Meta CAPI / TikTok Events API). The server looks the lead up by its
 * event_id and requires the httpOnly binding cookie set when the lead was submitted, so no
 * personal data leaves the browser here and nothing personal comes back.
 */
async function sendServerEvent(event: QueuedEvent): Promise<void> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), SERVER_TIMEOUT_MS);
  try {
    const response = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      keepalive: true,
      signal: controller.signal,
      body: JSON.stringify({
        event: event.name,
        event_id: event.eventId,
        event_source_url: window.location.href.split('#')[0]?.slice(0, 2000),
      }),
    });
    void response.body?.cancel();
  } catch {
    // Best effort: the browser pixels already carry the conversion.
  } finally {
    window.clearTimeout(timer);
  }
}
