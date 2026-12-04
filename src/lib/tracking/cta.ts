/*
 * CTA tracking convention. Any link or button that should report `cta_click` carries:
 *   data-cta-id="request-access"      what was clicked (lowercase letters, digits, - and _)
 *   data-cta-location="hero"          where it sits (hero, nav, band, footer, sticky, lp-header…)
 * One delegated listener (TrackingScripts) reads them, so server components only spread the
 * attributes: <Button {...ctaAttributes('request-access', 'hero')} />.
 * Contact channels use `data-contact-channel="email|whatsapp|phone|booking"` (booking → schedule_click).
 */
export function ctaAttributes(id: string, location: string) {
  return { 'data-cta-id': id, 'data-cta-location': location } as const;
}
