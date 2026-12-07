import { describe, expect, it } from 'vitest';
import { defaultSiteSettings } from '@/content/defaults/settings';
import { describeSchema } from '@/lib/admin/schema-describe';
import { generalSettingsSchema, settingsFormSchema, trackingSettingsSchema } from '@/lib/admin/settings-forms';
import { miamiLocalToIso, isoToMiamiLocal, parseTags } from '@/lib/admin/posts';
import { leadFiltersSchema, sanitizeSearch } from '@/lib/admin/leads';

describe('settings forms', () => {
  it('accepts the shipped defaults', () => {
    expect(generalSettingsSchema.safeParse(defaultSiteSettings).success).toBe(true);
    expect(trackingSettingsSchema.safeParse(defaultSiteSettings).success).toBe(true);
    expect(settingsFormSchema.safeParse({ ...defaultSiteSettings, private: { leadRecipients: ['team@example.com'] } }).success).toBe(true);
  });

  it('keeps measurement out of the general settings form', () => {
    const parsed = generalSettingsSchema.parse(defaultSiteSettings);
    expect(parsed).not.toHaveProperty('tracking');
    expect(parsed).not.toHaveProperty('verification');
  });

  it('rejects non-https links, bad WhatsApp numbers and invalid recipients', () => {
    expect(generalSettingsSchema.safeParse({ ...defaultSiteSettings, bookingUrl: 'http://example.com' }).success).toBe(false);
    expect(generalSettingsSchema.safeParse({ ...defaultSiteSettings, bookingUrl: 'javascript:alert(1)' }).success).toBe(false);
    expect(generalSettingsSchema.safeParse({ ...defaultSiteSettings, whatsapp: '305 555 0100' }).success).toBe(false);
    expect(generalSettingsSchema.safeParse({ ...defaultSiteSettings, whatsapp: '+13055550100' }).success).toBe(true);
    expect(settingsFormSchema.safeParse({ ...defaultSiteSettings, private: { leadRecipients: ['not-an-email'] } }).success).toBe(false);
  });

  it('only allows script-safe pixel IDs and verification codes', () => {
    const tracking = structuredClone(trackingSettingsSchema.parse(defaultSiteSettings));
    tracking.tracking.gtm = { id: 'GTM-ABC123', enabled: true };
    expect(trackingSettingsSchema.safeParse(tracking).success).toBe(true);
    tracking.tracking.gtm = { id: "GTM-1');alert(1)//", enabled: true };
    expect(trackingSettingsSchema.safeParse(tracking).success).toBe(false);
    const verification = structuredClone(trackingSettingsSchema.parse(defaultSiteSettings));
    verification.verification.google = '"><script>';
    expect(trackingSettingsSchema.safeParse(verification).success).toBe(false);
    const consent = { ...structuredClone(trackingSettingsSchema.parse(defaultSiteSettings)) };
    expect(trackingSettingsSchema.safeParse({ ...consent, tracking: { ...consent.tracking, consentMode: 'none' } }).success).toBe(false);
  });

  it('describes the settings schema as form fields (no raw JSON)', () => {
    const node = describeSchema(generalSettingsSchema);
    expect(node.kind).toBe('object');
    if (node.kind === 'object') {
      const fields = new Map(node.fields);
      expect(fields.has('legalName')).toBe(true);
      expect(fields.get('features')?.kind).toBe('object');
      // The WhatsApp number keeps its phone format: the form renders the calling-code control.
      expect(fields.get('whatsapp')).toEqual({ kind: 'string', format: 'e164' });
      expect(fields.get('bookingUrl')).toEqual({ kind: 'string' });
    }
  });
});

describe('admin helpers', () => {
  it('converts Miami wall-clock times across daylight saving', () => {
    expect(miamiLocalToIso('2026-01-15T09:30')).toBe('2026-01-15T14:30:00.000Z');
    expect(miamiLocalToIso('2026-07-15T09:30')).toBe('2026-07-15T13:30:00.000Z');
    expect(isoToMiamiLocal('2026-07-15T13:30:00.000Z')).toBe('2026-07-15T09:30');
  });

  it('dedupes tags', () => {
    expect(parseTags(' stablecoins, payments ,stablecoins,, ')).toEqual(['stablecoins', 'payments']);
  });

  it('strips PostgREST filter syntax from lead searches', () => {
    expect(sanitizeSearch('ana),status.eq.won,(x%')).not.toMatch(/[(),%]/);
    expect(sanitizeSearch('ana@example.com')).toBe('ana@example.com');
  });

  it('ignores unknown lead filter values', () => {
    const filters = leadFiltersSchema.parse({ status: 'hacked', type: 'rentals', volume: 'lt_10k', page: '-3' });
    expect(filters.status).toBeUndefined();
    expect(filters.type).toBe('rentals');
  });
});
