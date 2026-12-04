import { LEAD_EVENT } from '@/components/forms/leadEvent';
import { safeToken } from './events';
import { track } from './track';

/*
 * DOM listeners of the event layer (client only). Installed once per document by TrackingScripts;
 * the returned function removes them.
 *   walle:lead                → generate_lead (event_id from the form, deduplicated per tab)
 *   [data-cta-id] click       → cta_click (see ./cta.ts for the attribute convention)
 *   [data-contact-channel]    → contact_click (email, whatsapp, phone) / schedule_click (booking)
 *   first focus in a lead form (form[data-lead-ready]) → form_start
 */

const CONTACT_CHANNELS = new Set(['email', 'whatsapp', 'phone']);

export function installTrackingListeners(): () => void {
  const onLead = (event: WindowEventMap['walle:lead']) => {
    const detail = event.detail;
    if (!detail || typeof detail.eventId !== 'string') return;
    track(
      'generate_lead',
      {
        business_type: detail.businessType,
        monthly_volume: detail.monthlyVolume,
        locale: detail.locale,
        form_variant: detail.variant,
        ...(detail.landingSlug ? { landing_slug: detail.landingSlug } : {}),
      },
      detail.eventId,
    );
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const channelEl = target.closest<HTMLElement>('[data-contact-channel]');
    if (channelEl) {
      const channel = safeToken(channelEl.dataset.contactChannel);
      if (channel === 'booking') track('schedule_click', {});
      else if (channel && CONTACT_CHANNELS.has(channel)) track('contact_click', { channel });
    }
    const ctaEl = target.closest<HTMLElement>('[data-cta-id]');
    if (ctaEl) {
      const id = safeToken(ctaEl.dataset.ctaId);
      if (id)
        track('cta_click', {
          cta_id: id,
          location: safeToken(ctaEl.dataset.ctaLocation) ?? 'unknown',
        });
    }
  };

  const started = new WeakSet<HTMLFormElement>();
  const onFocusIn = (event: FocusEvent) => {
    const form =
      event.target instanceof Element
        ? event.target.closest<HTMLFormElement>('form[data-lead-ready]')
        : null;
    if (!form || started.has(form)) return;
    started.add(form);
    track('form_start', { form_variant: safeToken(form.dataset.variant) ?? 'full' });
  };

  window.addEventListener(LEAD_EVENT, onLead);
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('focusin', onFocusIn);
  return () => {
    window.removeEventListener(LEAD_EVENT, onLead);
    document.removeEventListener('click', onClick, { capture: true });
    document.removeEventListener('focusin', onFocusIn);
  };
}
