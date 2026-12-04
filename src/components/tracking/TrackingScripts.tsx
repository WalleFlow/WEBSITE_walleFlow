'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { useConsent } from '@/components/consent/useConsent';
import {
  ATTR_COOKIE,
  ATTR_MAX_AGE,
  nextAttribution,
  parseAttributionCookie,
  serializeAttribution,
} from '@/lib/tracking/attribution';
import { readCookie } from '@/lib/tracking/config';
import { installTrackingListeners } from '@/lib/tracking/listeners';
import { configureTracking, setConsent, track } from '@/lib/tracking/track';

/** Writes or refreshes `walle_attr` (only called with analytics or marketing consent). */
function captureAttribution() {
  const next = nextAttribution(parseAttributionCookie(readCookie(ATTR_COOKIE)), {
    url: window.location.href,
    referrer: document.referrer,
    now: Date.now(),
  });
  if (!next) return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${ATTR_COOKIE}=${serializeAttribution(next)}; Max-Age=${ATTR_MAX_AGE}; Path=/; SameSite=Lax${secure}`;
}

/**
 * The single measurement island (plan phase 5). Renders nothing. Reads the effective config and
 * the visitor's choice from the consent store (ConsentProvider). Injects no script and writes no
 * cookie until the choice allows the category; then loads the active integrations (only GTM when
 * GTM is on), sends page views on every navigation, captures attribution and installs the DOM
 * listeners (leads, CTAs, contact channels, form start).
 */
export function TrackingScripts() {
  const { ready, decided, choice, config } = useConsent();
  const pathname = usePathname();

  useEffect(() => installTrackingListeners(), []);

  useEffect(() => {
    if (!config || !ready) return;
    configureTracking(config);
    setConsent(choice, decided);
    // Attribution is analytics-class data: written with either category.
    if (decided && (choice.analytics || choice.marketing)) captureAttribution();
  }, [config, ready, decided, choice]);

  // One page_view per document path (buffered until the visitor decides).
  useEffect(() => {
    track('page_view', {
      page_path: pathname,
      page_location: window.location.href.split('#')[0] ?? pathname,
      page_title: document.title,
    });
  }, [pathname]);

  return null;
}
