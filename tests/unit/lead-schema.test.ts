import { describe, expect, it } from 'vitest';
import {
  dialCodeOf,
  isPhoneCountryCode,
  phoneCountryCodes,
  phoneCountryOptions,
  splitE164,
  type PhoneCountryCode,
} from '@/lib/phone/countries';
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
  ])('normalizes %s to %s (default country: US)', (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });

  it.each(['555-0100', '+0 305 555 0100', '+1234', '2 305 555 0100', 'call me', '+1 305 555 0100 ext 2', '+1234567890123456'])(
    'rejects %s',
    (raw) => {
      expect(normalizePhone(raw)).toBeNull();
    },
  );

  it.each<[string, PhoneCountryCode, string]>([
    ['20 7946 0958', 'GB', '+442079460958'],
    ['300 123 4567', 'CO', '+573001234567'],
    ['55 1234 5678', 'MX', '+525512345678'],
    ['612 34 56 78', 'ES', '+34612345678'],
    ['50 123 4567', 'AE', '+971501234567'],
    ['1234', 'NU', '+6831234'],
    ['1234567890123', 'GB', '+441234567890123'],
    ['123456789012', 'AE', '+971123456789012'],
    ['020 7946 0958', 'GB', '+442079460958'],
    ['030 1234567', 'DE', '+49301234567'],
    ['06 1234 5678', 'IT', '+390612345678'],
    ['07 07 12 34 56', 'CI', '+2250707123456'],
    ['8 912 345 67 89', 'RU', '+79123456789'],
    ['912 345 67 89', 'RU', '+79123456789'],
    ['0034 612 34 56 78', 'ES', '+34612345678'],
    ['00 44 20 7946 0958', 'MX', '+442079460958'],
    ['011 44 20 7946 0958', 'US', '+442079460958'],
  ])('builds E.164 from %s and %s', (raw, country, expected) => {
    expect(normalizePhone(raw, country)).toBe(expected);
  });

  it.each<[string, PhoneCountryCode, string]>([
    ['(416) 555-0199', 'CA', '+14165550199'],
    ['787 555 0100', 'PR', '+17875550100'],
    ['1 809 555 0100', 'DO', '+18095550100'],
    ['305.555.0100', 'US', '+13055550100'],
  ])('applies the +1 rules to %s in %s', (raw, country, expected) => {
    expect(normalizePhone(raw, country)).toBe(expected);
  });

  it.each<[string, PhoneCountryCode]>([
    ['305 555 010', 'CA'],
    ['2 305 555 0100', 'PR'],
    ['305 555 01000', 'US'],
    ['123', 'GB'],
    ['123456789012345', 'GB'],
    ['12345678901234', 'GB'],
    ['1234567890123', 'AE'],
    ['20 7946 0958 ext 2', 'GB'],
    ['20+7946 0958', 'GB'],
    ['', 'GB'],
    ['12345', 'RU'],
    ['00000', 'GB'],
    ['0053 7 123 4567', 'ES'],
  ])('rejects %s in %s', (raw, country) => {
    expect(normalizePhone(raw, country)).toBeNull();
  });

  it('takes a number typed with "+" as is and ignores the country', () => {
    expect(normalizePhone('+44 20 7946 0958', 'US')).toBe('+442079460958');
    expect(normalizePhone('+1 (305) 555-0100', 'GB')).toBe('+13055550100');
    expect(normalizePhone('+57 300 123 4567', 'MX')).toBe('+573001234567');
    expect(normalizePhone('+0 20 7946 0958', 'GB')).toBeNull();
  });

  it('rejects the blocked calling codes however they are typed', () => {
    expect(normalizePhone('+53 7 123 4567')).toBeNull();
    expect(normalizePhone('+98 21 1234 5678', 'GB')).toBeNull();
    expect(normalizePhone('+850 2 123 4567')).toBeNull();
    expect(normalizePhone('+963 11 123 4567')).toBe('+963111234567');
  });
});

describe('phone countries', () => {
  it.each([
    ['+13055550100', 'US', '3055550100'],
    ['+442079460958', 'GB', '2079460958'],
    ['+573001234567', 'CO', '3001234567'],
    ['+525512345678', 'MX', '5512345678'],
    ['+97150123456', 'AE', '50123456'],
    ['+79161234567', 'RU', '9161234567'],
  ])('splits %s into %s and the national number', (value, country, national) => {
    expect(splitE164(value)).toEqual({ country, national });
  });

  it('returns a value that is not E.164 whole, with the default country', () => {
    expect(splitE164('')).toEqual({ country: 'US', national: '' });
    expect(splitE164('305 555')).toEqual({ country: 'US', national: '305 555' });
  });

  it('lists ISO2 codes with their calling codes; NANP members share 1', () => {
    expect(phoneCountryCodes.every((code) => /^[A-Z]{2}$/.test(code))).toBe(true);
    expect(new Set(phoneCountryCodes).size).toBe(phoneCountryCodes.length);
    for (const code of ['US', 'CA', 'PR', 'DO'] as const) expect(dialCodeOf(code)).toBe('1');
    expect(dialCodeOf('GB')).toBe('44');
    expect(dialCodeOf('MX')).toBe('52');
    expect(isPhoneCountryCode('CO')).toBe(true);
    expect(isPhoneCountryCode('ZZ')).toBe(false);
    expect(isPhoneCountryCode('toString')).toBe(false);
    for (const code of ['CU', 'IR', 'KP']) expect(isPhoneCountryCode(code)).toBe(false);
    expect(isPhoneCountryCode('SY')).toBe(true);
  });

  it.each([
    ['en', 'United States (+1)', 'Mexico (+52)'],
    ['es', 'Estados Unidos (+1)', 'México (+52)'],
  ])('builds the %s options: United States first, then by localized name', (locale, first, mexico) => {
    const options = phoneCountryOptions(locale);
    expect(options).toHaveLength(phoneCountryCodes.length);
    expect(options[0]).toEqual({ value: 'US', label: first });
    expect(options.find((option) => option.value === 'MX')?.label).toBe(mexico);
    const rest = options.slice(1).map((option) => option.label);
    expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b, locale)));
  });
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
      businessTypeOther: undefined,
      monthlyVolume: '10k_50k',
      message: undefined,
      consentPrivacy: true,
      consentMarketing: false,
    });
  });

  it('treats an empty phone as absent, whatever the country', () => {
    expect(leadFieldsSchema.parse({ ...valid, phone: '  ' }).phone).toBeUndefined();
    expect(leadFieldsSchema.parse({ ...valid, phoneCountry: 'GB', phone: '' }).phone).toBeUndefined();
  });

  it('builds the E.164 phone from the chosen country and drops the country from the output', () => {
    const result = leadFieldsSchema.parse({ ...valid, phoneCountry: 'MX', phone: '55 1234 5678' });
    expect(result.phone).toBe('+525512345678');
    expect(result).not.toHaveProperty('phoneCountry');
    expect(leadFieldsSchema.parse({ ...valid, phoneCountry: 'MX', phone: '+1 305 555 0100' }).phone).toBe(
      '+13055550100',
    );
  });

  it('defaults the country to US when the client does not send it', () => {
    expect(valid).not.toHaveProperty('phoneCountry');
    expect(leadFieldsSchema.parse(valid).phone).toBe('+13055550100');
  });

  it('rejects a number that does not fit the chosen country, under the phone key', () => {
    expect(errorsOf({ ...valid, phoneCountry: 'CA', phone: '555 0100' })).toEqual({ phone: 'phone' });
    expect(errorsOf({ ...valid, phoneCountry: 'GB', phone: '123' })).toEqual({ phone: 'phone' });
  });

  it('rejects a country that is not in the list with the phone message', () => {
    expect(errorsOf({ ...valid, phoneCountry: 'ZZ' as PhoneCountryCode })).toEqual({ phoneCountry: 'phone' });
  });

  it('reports a bad phone together with the other field errors', () => {
    expect(errorsOf({ ...emptyLeadFields, phone: '12345' })).toEqual({
      name: 'name',
      email: 'email',
      company: 'company',
      phone: 'phone',
      businessType: 'businessType',
      monthlyVolume: 'monthlyVolume',
      consentPrivacy: 'consentPrivacy',
    });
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

  it('requires the detail only for "other", with 2–80 characters after cleaning', () => {
    const other = { ...valid, businessType: 'other' };
    expect(errorsOf(other)).toEqual({ businessTypeOther: 'businessTypeOther' });
    expect(errorsOf({ ...other, businessTypeOther: '   ' })).toEqual({ businessTypeOther: 'businessTypeOther' });
    expect(errorsOf({ ...other, businessTypeOther: 'A' })).toEqual({ businessTypeOther: 'businessTypeOther' });
    expect(errorsOf({ ...other, businessTypeOther: 'x'.repeat(81) })).toEqual({
      businessTypeOther: 'businessTypeOther',
    });
    expect(leadFieldsSchema.parse({ ...other, businessTypeOther: 'x'.repeat(80) }).businessTypeOther).toHaveLength(80);
    expect(leadFieldsSchema.parse({ ...other, businessTypeOther: '  Food\ntruck ' }).businessTypeOther).toBe(
      'Food truck',
    );
  });

  it('ignores and drops the detail when another type is chosen', () => {
    for (const businessTypeOther of ['', 'A', 'x'.repeat(200)]) {
      const result = leadFieldsSchema.parse({ ...valid, businessType: 'retail', businessTypeOther });
      expect(result.businessTypeOther).toBeUndefined();
    }
  });

  it('reports a missing "other" detail together with the other field errors', () => {
    expect(errorsOf({ ...emptyLeadFields, businessType: 'other' })).toEqual({
      name: 'name',
      email: 'email',
      company: 'company',
      businessTypeOther: 'businessTypeOther',
      monthlyVolume: 'monthlyVolume',
      consentPrivacy: 'consentPrivacy',
    });
  });

  it('offers only the standard business types, "other" last', () => {
    expect(businessTypes).toEqual([
      'rentals',
      'home_services',
      'restaurants',
      'retail',
      'ecommerce',
      'professional_services',
      'beauty',
      'fitness',
      'education',
      'events',
      'auto_services',
      'other',
    ]);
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
      expect(messages.form.phoneCountry).toBeTruthy();
      expect(messages.form.businessTypeOther).toBeTruthy();
      expect(messages.email.notification.otherBusinessType).toContain('{detail}');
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
