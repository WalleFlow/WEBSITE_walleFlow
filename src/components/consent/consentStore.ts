import { readCookie, type TrackingConfig } from '@/lib/tracking/config';
import {
  CONSENT_COOKIE,
  CONSENT_MAX_AGE,
  GEO_COOKIE,
  acceptAll,
  applyGpc,
  normalizeCountry,
  parseConsent,
  resolveConsent,
  serializeConsent,
  DENIED,
  type ConsentChoice,
  type ConsentResolution,
} from '@/lib/tracking/consent';

/*
 * Client consent store (one per document, shared by the banner, the preferences sheet, the
 * footer buttons and TrackingScripts through useSyncExternalStore). Reads `walle_consent`,
 * `walle_geo` and the GPC signal; writes `walle_consent` when the visitor chooses.
 */

export interface ConsentSnapshot extends ConsentResolution {
  ready: boolean;
  gpc: boolean;
  preferencesOpen: boolean;
  /** Effective public measurement config (null until initialised). */
  config: TrackingConfig | null;
}

const SERVER_SNAPSHOT: ConsentSnapshot = {
  ready: false,
  gpc: false,
  preferencesOpen: false,
  config: null,
  choice: DENIED,
  decided: false,
  showBanner: false,
  source: 'opt-in-default',
};

let snapshot: ConsentSnapshot = SERVER_SNAPSHOT;
let settings: { version: string; key: string } | null = null;
const listeners = new Set<() => void>();

function emit(next: ConsentSnapshot) {
  snapshot = next;
  document.documentElement.dataset.consentBanner =
    next.showBanner && next.ready ? 'open' : 'closed';
  for (const listener of listeners) listener();
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getConsentSnapshot = () => snapshot;
export const getServerConsentSnapshot = () => SERVER_SNAPSHOT;

function gpcSignal(): boolean {
  return (
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  );
}

/** Reads the cookies once per document (and again if the config changes). */
export function initConsent(config: TrackingConfig): void {
  const key = JSON.stringify(config);
  if (settings && settings.key === key && snapshot.ready) return;
  const { consentVersion: version, consentMode: mode } = config;
  settings = { version, key };
  const gpc = gpcSignal();
  const resolution = resolveConsent({
    stored: parseConsent(readCookie(CONSENT_COOKIE)),
    version,
    mode,
    country: normalizeCountry(readCookie(GEO_COOKIE)),
    gpc,
  });
  emit({ ...resolution, ready: true, gpc, preferencesOpen: false, config });
}

function writeCookie(choice: ConsentChoice, version: string) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${CONSENT_COOKIE}=${serializeConsent(choice, version)}; Max-Age=${CONSENT_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

/** Saves a choice (GPC keeps marketing off), hides the banner and closes the sheet. */
export function saveConsent(choice: ConsentChoice): void {
  if (!settings) return;
  const final = applyGpc(choice, snapshot.gpc);
  writeCookie(final, settings.version);
  emit({
    ...snapshot,
    choice: final,
    decided: true,
    showBanner: false,
    source: 'stored',
    preferencesOpen: false,
  });
}

export const acceptAllConsent = () => saveConsent(acceptAll(snapshot.gpc));
export const rejectAllConsent = () => saveConsent(DENIED);

export function openPreferences(): void {
  if (!snapshot.ready) return;
  emit({ ...snapshot, preferencesOpen: true });
}

export function closePreferences(): void {
  emit({ ...snapshot, preferencesOpen: false });
}
