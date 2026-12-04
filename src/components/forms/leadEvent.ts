import type { BusinessType, MonthlyVolume } from '@/lib/validation/lead';

/**
 * DOM event fired on `window` after a lead is accepted (before any redirect). Phase 5 listens
 * to it to send `generate_lead` to the active destinations, deduplicated by `eventId`.
 * The detail never contains personal data.
 */
export const LEAD_EVENT = 'walle:lead';

export interface LeadEventDetail {
  eventId: string;
  businessType: BusinessType;
  monthlyVolume: MonthlyVolume;
  locale: 'en' | 'es';
  variant: 'full' | 'short';
  landingSlug: string | null;
  sourcePath: string;
}

declare global {
  interface WindowEventMap {
    'walle:lead': CustomEvent<LeadEventDetail>;
  }
}

export function dispatchLeadEvent(detail: LeadEventDetail): void {
  window.dispatchEvent(new CustomEvent(LEAD_EVENT, { detail }));
}
