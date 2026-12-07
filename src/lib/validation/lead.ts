import { z } from 'zod';
import {
  blockedCallingCodes,
  DEFAULT_PHONE_COUNTRY,
  phoneCountryCodes,
  phoneDialCodes,
  type PhoneCountryCode,
} from '@/lib/phone/countries';

/*
 * Lead form schema shared by the client (React Hook Form) and the `submitLead` Server Action.
 * Error messages are message KEYS of `contact.errors` (src/messages/{en,es}/contact.json), so
 * the client can localize them and the server can return them without any copy.
 * Lengths: docs/03-contenido.md (Contact form table).
 */

/**
 * Stable keys stored in `leads.business_type`. Labels: `contact.options.businessType.<key>`.
 * Standard, non-restricted categories only (docs/00-brief); `other` asks for a short detail.
 */
export const businessTypes = [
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
] as const;
export type BusinessType = (typeof businessTypes)[number];

/** Stable keys stored in `leads.monthly_volume`. Labels: `contact.options.monthlyVolume.<key>`. */
export const monthlyVolumes = ['lt_10k', '10k_50k', '50k_250k', 'gt_250k', 'unsure'] as const;
export type MonthlyVolume = (typeof monthlyVolumes)[number];

/** Keys of `contact.errors`. */
export const leadErrorKeys = [
  'name',
  'email',
  'company',
  'phone',
  'businessType',
  'businessTypeOther',
  'monthlyVolume',
  'message',
  'consentPrivacy',
  'verification',
  'rateLimited',
  'generic',
] as const;
export type LeadErrorKey = (typeof leadErrorKeys)[number];

export const leadLimits = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  company: { min: 2, max: 120 },
  phone: { max: 32 },
  businessTypeOther: { min: 2, max: 80 },
  message: { max: 2000 },
} as const;

/** Plans whose international numbers keep the national leading "0". */
const keepsLeadingZero: ReadonlySet<PhoneCountryCode> = new Set(['IT', 'SM', 'VA', 'CI']);

/**
 * Builds an E.164 number from what was typed and the country chosen in the select, without a
 * phone library. Spaces, dots, dashes and parentheses are ignored; anything else is rejected.
 * - A number typed with a leading "+", or with the international prefix of the chosen country
 *   ("00", or "011" in the +1 plan), is taken as a full international number and the select is
 *   ignored.
 * - Calling code 1 (North American Numbering Plan): exactly 10 national digits, or 11 starting
 *   with the trunk "1".
 * - Calling code 7 (Russia, Kazakhstan): the trunk "8" before the 10 national digits is dropped.
 * - Any other code: 4–14 national digits after dropping a trunk "0".
 * The result has 7–15 digits, the first one 1–9 (E.164), and no blocked calling code.
 * Returns `null` when the number cannot be valid.
 */
export function normalizePhone(
  raw: string,
  country: PhoneCountryCode = DEFAULT_PHONE_COUNTRY,
): string | null {
  const trimmed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');
  const dial = phoneDialCodes[country];
  const exitPrefix = dial === '1' ? '011' : '00';
  if (trimmed.startsWith('+')) return toE164(digits);
  if (digits.startsWith(exitPrefix)) return toE164(digits.slice(exitPrefix.length));
  if (dial === '1') {
    if (/^\d{10}$/.test(digits)) return toE164(`1${digits}`);
    if (/^1\d{10}$/.test(digits)) return toE164(digits);
    return null;
  }
  // A national trunk prefix is not dialled from abroad: "8" in the +7 plan, "0" elsewhere (UK
  // "020…", Germany "030…"), except in the plans that keep the "0" (Italy, San Marino, Vatican
  // City, Côte d'Ivoire).
  let national = digits;
  if (dial === '7') {
    if (/^8\d{10}$/.test(digits)) national = digits.slice(1);
  } else if (digits.startsWith('0') && !keepsLeadingZero.has(country)) {
    national = digits.slice(1);
  }
  if (!/^\d{4,14}$/.test(national)) return null;
  return toE164(`${dial}${national}`);
}

/** "+" and the digits when they form an E.164 number outside the blocked calling codes. */
function toE164(digits: string): string | null {
  if (!/^[1-9]\d{6,14}$/.test(digits)) return null;
  if (blockedCallingCodes.some((code) => digits.startsWith(code))) return null;
  return `+${digits}`;
}

// C0 controls except TAB/LF, DEL, and the bidi embedding/override/isolate controls
// (U+202A–U+202E, U+2066–U+2069). CR is dropped too: line breaks are normalised to LF first.
const CONTROLS_MULTILINE = /[\u0000-\u0008\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g;
// Single-line fields also lose TAB and LF (they become spaces, so words do not merge).
const LINE_BREAKS = /[\t\n]/g;

/**
 * Removes control characters from free text (SA-008) BEFORE trimming and length checks:
 * NUL would make Postgres reject the row (22P05) and lose the lead; bidi overrides can spoof
 * how a name looks in the admin and in the notification email. Letters (accents, ñ), emoji and
 * every other printable character are kept.
 */
export function stripControlChars(value: string, options: { multiline?: boolean } = {}): string {
  const normalized = value.replace(/\r\n?/g, '\n');
  const cleaned = normalized.replace(CONTROLS_MULTILINE, '');
  return options.multiline ? cleaned : cleaned.replace(LINE_BREAKS, ' ');
}

const singleLine = (value: string) => stripControlChars(value);
const multiLine = (value: string) => stripControlChars(value, { multiline: true });

/** A cross-field rule runs only when the fields it reads parsed cleanly on their own. */
function fieldsParsed(...names: string[]) {
  return (payload: z.core.ParsePayload) =>
    !payload.issues.some((issue) => names.includes(String(issue.path?.[0])));
}

/** Field-by-field rules. Cross-field rules and the normalized output: `leadFieldsSchema`. */
const leadFieldsObject = z.object({
  name: z
    .string()
    .overwrite(singleLine)
    .trim()
    .min(leadLimits.name.min, { error: 'name' })
    .max(leadLimits.name.max, { error: 'name' }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(leadLimits.email.max, { error: 'email' })
    .pipe(z.email({ error: 'email' })),
  company: z
    .string()
    .overwrite(singleLine)
    .trim()
    .min(leadLimits.company.min, { error: 'company' })
    .max(leadLimits.company.max, { error: 'company' }),
  // ISO2 of the calling-code select. A client without the select gets the US default.
  phoneCountry: z.enum(phoneCountryCodes, { error: 'phone' }).default(DEFAULT_PHONE_COUNTRY),
  // As typed; validated and turned into E.164 together with `phoneCountry` (empty = no phone).
  phone: z.string().max(leadLimits.phone.max, { error: 'phone' }),
  // Inputs are plain strings so the selects can start on the empty "Choose one" option.
  businessType: z.string().pipe(z.enum(businessTypes, { error: 'businessType' })),
  // Read only when `businessType` is `other` (the field is not shown otherwise).
  businessTypeOther: z.string().overwrite(singleLine).trim().optional(),
  monthlyVolume: z.string().pipe(z.enum(monthlyVolumes, { error: 'monthlyVolume' })),
  message: z
    .string()
    .overwrite(multiLine)
    .trim()
    .max(leadLimits.message.max, { error: 'message' })
    .transform((value) => (value === '' ? undefined : value)),
  consentPrivacy: z.boolean().refine((accepted) => accepted, { error: 'consentPrivacy' }),
  consentMarketing: z.boolean(),
});

/**
 * Visible fields of the form (input = what the browser holds, output = normalized values).
 * The output keeps the shape the database, admin, CSV and emails expect: `phone` is E.164 or
 * undefined, `businessTypeOther` is set only for `other`, and the select's country is dropped.
 */
export const leadFieldsSchema = leadFieldsObject
  .superRefine(
    (fields, ctx) => {
      if (fields.phone.trim() !== '' && !normalizePhone(fields.phone, fields.phoneCountry)) {
        ctx.addIssue({ code: 'custom', message: 'phone', path: ['phone'], input: fields.phone });
      }
    },
    { when: fieldsParsed('phone', 'phoneCountry') },
  )
  .superRefine(
    (fields, ctx) => {
      if (fields.businessType !== 'other') return;
      const detail = fields.businessTypeOther ?? '';
      const { min, max } = leadLimits.businessTypeOther;
      if (detail.length < min || detail.length > max) {
        ctx.addIssue({
          code: 'custom',
          message: 'businessTypeOther',
          path: ['businessTypeOther'],
          input: fields.businessTypeOther,
        });
      }
    },
    { when: fieldsParsed('businessType', 'businessTypeOther') },
  )
  .transform(({ phone, phoneCountry, businessTypeOther, ...fields }) => ({
    ...fields,
    phone: phone.trim() === '' ? undefined : (normalizePhone(phone, phoneCountry) ?? undefined),
    businessTypeOther: fields.businessType === 'other' ? businessTypeOther : undefined,
  }));

export type LeadFieldsInput = z.input<typeof leadFieldsSchema>;
export type LeadFields = z.output<typeof leadFieldsSchema>;
export type LeadFieldName = keyof LeadFieldsInput;

/** Empty form state. Selects start on the "Choose one" placeholder (empty string). */
export const emptyLeadFields: LeadFieldsInput = {
  name: '',
  email: '',
  company: '',
  phoneCountry: DEFAULT_PHONE_COUNTRY,
  phone: '',
  businessType: '',
  businessTypeOther: '',
  monthlyVolume: '',
  message: '',
  consentPrivacy: false,
  consentMarketing: false,
};

/** Attribution read from the current URL by the client (used only when there is no cookie). */
export const urlAttributionKeys = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'ttclid',
  'li_fat_id',
] as const;

const urlAttributionShape = Object.fromEntries(
  urlAttributionKeys.map((key) => [key, z.string().max(500).optional()]),
) as Record<(typeof urlAttributionKeys)[number], z.ZodOptional<z.ZodString>>;

/** Everything the client sends besides the fields. Unknown keys are stripped. */
export const leadEnvelopeSchema = z.object({
  /** `ts.hmac` from `beginLead()`. */
  token: z.string().max(200),
  /** Honeypot: must stay empty. */
  website: z.string().max(500),
  /** Present only when Turnstile is configured. */
  turnstileToken: z.string().max(4096).optional(),
  /** Generated in the browser; deduplicates pixel and server events (docs/05). */
  eventId: z.uuid(),
  locale: z.enum(['en', 'es']),
  sourcePath: z
    .string()
    .max(2000)
    // No whitespace and no control characters (a NUL would make the insert fail).
    .regex(/^\/[^\s\u0000-\u001F\u007F]*$/)
    .optional(),
  landingSlug: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{0,119}$/)
    .optional(),
  referrer: z.string().max(2000).optional(),
  attribution: z.object(urlAttributionShape).optional(),
});
export type LeadEnvelope = z.infer<typeof leadEnvelopeSchema>;

export interface LeadSubmission extends LeadEnvelope {
  fields: LeadFieldsInput;
}

/** What `submitLead` returns. Never contains personal or internal details. */
export type SubmitLeadResult =
  | { status: 'success' }
  | { status: 'invalid'; fields: Partial<Record<LeadFieldName, LeadErrorKey>> }
  | { status: 'error'; error: 'verification' | 'rateLimited' | 'generic' };

/** Field errors of a failed parse, as `contact.errors` keys (first issue per field). */
export function fieldErrorKeys(
  error: z.ZodError,
): Partial<Record<LeadFieldName, LeadErrorKey>> {
  const result: Partial<Record<LeadFieldName, LeadErrorKey>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field !== 'string' || !(field in leadFieldsObject.shape)) continue;
    const name = field as LeadFieldName;
    if (result[name]) continue;
    const key = (leadErrorKeys as readonly string[]).includes(issue.message)
      ? (issue.message as LeadErrorKey)
      : name === 'consentMarketing'
        ? 'generic'
        : name === 'phoneCountry'
          ? 'phone'
          : name;
    result[name] = key;
  }
  return result;
}
