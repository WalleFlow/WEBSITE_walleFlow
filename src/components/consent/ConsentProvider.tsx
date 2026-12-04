'use client';

import { useEffect, type ReactNode } from 'react';
import {
  readCookie,
  TEST_OVERRIDE_COOKIE,
  toTrackingConfig,
  type TrackingConfig,
  type TrackingSettings,
} from '@/lib/tracking/config';
import { initConsent } from './consentStore';

interface ConsentProviderProps {
  /** Public measurement config (IDs, consent mode, consent version) built on the server. */
  config: TrackingConfig;
  /**
   * Raw tracking settings, passed ONLY by test builds (NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1) so the
   * e2e override cookie can be applied in the browser. `null` in every other build.
   */
  testSettings?: TrackingSettings | null;
  children?: ReactNode;
}

/**
 * Initialises the document-wide consent store after hydration: reads `walle_consent`,
 * `walle_geo` and the GPC signal, and publishes the effective measurement config. The banner,
 * the preferences sheet, the footer buttons and TrackingScripts subscribe to that store.
 */
export function ConsentProvider({ config, testSettings = null, children }: ConsentProviderProps) {
  useEffect(() => {
    if (!testSettings) {
      initConsent(config);
      return;
    }
    // Test builds only: the zod parser of the override is loaded on demand, after zod's jitless
    // setting (D-134; no longer in the root layout, D-160).
    let cancelled = false;
    void import('@/components/security/ZodJitless')
      .then(() => import('@/lib/tracking/test-override'))
      .then(({ applyTrackingOverride }) => {
        if (cancelled) return;
        const tracking = applyTrackingOverride(testSettings, readCookie(TEST_OVERRIDE_COOKIE));
        initConsent(toTrackingConfig(tracking, config.consentVersion));
      });
    return () => {
      cancelled = true;
    };
  }, [config, testSettings]);

  return children ?? null;
}
