import { z } from 'zod';

/*
 * Lead form schema shared by the client (React Hook Form) and the `submitLead` Server Action.
 * Error messages are message KEYS of `contact.errors` (src/messages/{en,es}/contact.json), so
 * the client can localize them and the server can return them without any copy.
 * Lengths: docs/03-contenido.md (Contact form table).
 */

/** Stable keys stored in `leads.business_type`. Labels: `contact.options.businessType.<key>`. */
export const businessTypes = ['rentals', 'home_services', 'restaurants', 'other'] as const;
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
  message: { max: 2000 },
} as const;

/**
 * Normalizes a phone number to E.164 without a phone library (plan, phase 4):
 * - "+" followed by 7–15 digits (first digit 1–9) is kept as is;
 * - 10 digits, or 11 digits starting with 1, are treated as US/Canada numbers;
 * - anything else is rejected (`null`).
 * Spaces, dots, dashes and parentheses are ignored.
 */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (hasPlus) {
    return /^[1-9]\d{6,14}$/.test(digits) ? `+${digits}` : null;
  }
  if (/^\d{10}$/.test(digits)) return `+1${digits}`;
  if (/^1\d{10}$/.test(digits)) return `+${digits}`;
  return null;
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

/** Visible fields of the form (input = what the browser holds, output = normalized values). */
export const leadFieldsSchema = z.object({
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
  phone: z
    .string()
    .max(leadLimits.phone.max, { error: 'phone' })
    .transform((value, ctx) => {
      if (value.trim() === '') return undefined;
      const normalized = normalizePhone(value);
      if (!normalized) {
        ctx.issues.push({ code: 'custom', message: 'phone', input: value });
        return z.NEVER;
      }
      return normalized;
    }),
  // Inputs are plain strings so the selects can start on the empty "Choose one" option.
  businessType: z.string().pipe(z.enum(businessTypes, { error: 'businessType' })),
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

export type LeadFieldsInput = z.input<typeof leadFieldsSchema>;
export type LeadFields = z.output<typeof leadFieldsSchema>;
export type LeadFieldName = keyof LeadFieldsInput;

/** Empty form state. Selects start on the "Choose one" placeholder (empty string). */
export const emptyLeadFields: LeadFieldsInput = {
  name: '',
  email: '',
  company: '',
  phone: '',
  businessType: '',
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
    if (typeof field !== 'string' || !(field in leadFieldsSchema.shape)) continue;
    const name = field as LeadFieldName;
    if (result[name]) continue;
    const key = (leadErrorKeys as readonly string[]).includes(issue.message)
      ? (issue.message as LeadErrorKey)
      : name === 'consentMarketing'
        ? 'generic'
        : (name as LeadErrorKey);
    result[name] = key;
  }
  return result;
}
