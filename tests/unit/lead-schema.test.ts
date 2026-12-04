import { describe, expect, it } from 'vitest';
import en from '@/messages/en/contact.json';
import es from '@/messages/es/contact.json';
import {
  businessTypes,
  emptyLeadFields,
  fieldErrorKeys,
  leadEnvelopeSchema,
  leadErrorKeys,
  leadFieldsSchema,
  monthlyVolumes,
  normalizePhone,
  type LeadFieldsInput,
} from '@/lib/validation/lead';

const valid: LeadFieldsInput = {
  name: '  Ana María Pérez ',
  email: '  Ana@Example.COM ',
  company: 'Sunset Boats',
  phone: '(305) 555-0100',
  businessType: 'rentals',
  monthlyVolume: '10k_50k',
  message: '  ',
  consentPrivacy: true,
  consentMarketing: false,
};

function errorsOf(input: LeadFieldsInput) {
  const result = leadFieldsSchema.safeParse(input);
  expect(result.success).toBe(false);
  return result.success ? {} : fieldErrorKeys(result.error);
}

describe('normalizePhone', () => {
  it.each([
    ['+1 305 555 0100', '+13055550100'],
    ['+44 20 7946 0958', '+442079460958'],
    ['305-555-0100', '+13055550100'],
    ['(305) 555.0100', '+13055550100'],
    ['1 305 555 0100', '+13055550100'],
    ['+573001234567', '+573001234567'],
  ])('normalizes %s to %s', (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });

  it.each(['555-0100', '+0 305 555 0100', '+1234', '2 305 555 0100', 'call me', '+1 305 555 0100 ext 2', '+1234567890123456'])(
    'rejects %s',
    (raw) => {
      expect(normalizePhone(raw)).toBeNull();
    },
  );
});

describe('leadFieldsSchema', () => {
  it('normalizes a valid submission', () => {
    const result = leadFieldsSchema.parse(valid);
    expect(result).toEqual({
      name: 'Ana María Pérez',
      email: 'ana@example.com',
      company: 'Sunset Boats',
      phone: '+13055550100',
      businessType: 'rentals',
      monthlyVolume: '10k_50k',
      message: undefined,
      consentPrivacy: true,
      consentMarketing: false,
    });
  });

  it('treats an empty phone as absent', () => {
    expect(leadFieldsSchema.parse({ ...valid, phone: '  ' }).phone).toBeUndefined();
  });

  it('reports every required field of the empty form with its message key', () => {
    expect(errorsOf(emptyLeadFields)).toEqual({
      name: 'name',
      email: 'email',
      company: 'company',
      businessType: 'businessType',
      monthlyVolume: 'monthlyVolume',
      consentPrivacy: 'consentPrivacy',
    });
  });

  it('enforces the docs/03 lengths', () => {
    expect(errorsOf({ ...valid, name: 'A' })).toEqual({ name: 'name' });
    expect(errorsOf({ ...valid, name: 'A'.repeat(101) })).toEqual({ name: 'name' });
    expect(errorsOf({ ...valid, company: 'B' })).toEqual({ company: 'company' });
    expect(errorsOf({ ...valid, company: 'B'.repeat(121) })).toEqual({ company: 'company' });
    expect(errorsOf({ ...valid, message: 'm'.repeat(2001) })).toEqual({ message: 'message' });
    expect(leadFieldsSchema.safeParse({ ...valid, message: 'm'.repeat(2000) }).success).toBe(true);
  });

  it('rejects invalid emails, phones and unknown option keys', () => {
    expect(errorsOf({ ...valid, email: 'not-an-email' })).toEqual({ email: 'email' });
    expect(errorsOf({ ...valid, phone: '12345' })).toEqual({ phone: 'phone' });
    expect(errorsOf({ ...valid, businessType: 'casino' })).toEqual({ businessType: 'businessType' });
    expect(errorsOf({ ...valid, monthlyVolume: '1m' })).toEqual({ monthlyVolume: 'monthlyVolume' });
  });

  it('requires the privacy consent', () => {
    expect(errorsOf({ ...valid, consentPrivacy: false })).toEqual({ consentPrivacy: 'consentPrivacy' });
  });
});

describe('leadEnvelopeSchema', () => {
  const envelope = {
    token: '1733300000000.abc',
    website: '',
    eventId: '6f1c3c8e-3f7a-4c1e-9c39-2a8d4c1b7e10',
    locale: 'es',
    sourcePath: '/es/contacto',
  };

  it('accepts a normal envelope and strips unknown keys', () => {
    const parsed = leadEnvelopeSchema.parse({ ...envelope, admin: true });
    expect(parsed).not.toHaveProperty('admin');
  });

  it('rejects a bad event id, locale, path or landing slug', () => {
    expect(leadEnvelopeSchema.safeParse({ ...envelope, eventId: 'x' }).success).toBe(false);
    expect(leadEnvelopeSchema.safeParse({ ...envelope, locale: 'fr' }).success).toBe(false);
    expect(leadEnvelopeSchema.safeParse({ ...envelope, sourcePath: 'https://evil.test' }).success).toBe(false);
    expect(leadEnvelopeSchema.safeParse({ ...envelope, landingSlug: '../x' }).success).toBe(false);
  });
});

describe('contact messages', () => {
  it('have a label for every stored option key and an error for every key, in both languages', () => {
    for (const messages of [en, es]) {
      for (const key of businessTypes) expect(messages.options.businessType[key]).toBeTruthy();
      for (const key of monthlyVolumes) expect(messages.options.monthlyVolume[key]).toBeTruthy();
      for (const key of leadErrorKeys) expect(messages.errors[key]).toBeTruthy();
    }
  });

  it('use the Spanish volume labels of the plan', () => {
    expect(Object.values(es.options.monthlyVolume)).toEqual([
      'Menos de USD 10.000',
      'USD 10.000 a 50.000',
      'USD 50.000 a 250.000',
      'Más de USD 250.000',
      'Aún no lo sé',
    ]);
  });
});
