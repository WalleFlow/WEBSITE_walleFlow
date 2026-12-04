'use client';

import { useSyncExternalStore } from 'react';
import {
  getConsentSnapshot,
  getServerConsentSnapshot,
  subscribeConsent,
  type ConsentSnapshot,
} from './consentStore';

/** Current consent snapshot. On the server and before hydration: `ready: false`. */
export function useConsent(): ConsentSnapshot {
  return useSyncExternalStore(subscribeConsent, getConsentSnapshot, getServerConsentSnapshot);
}
