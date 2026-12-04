import { z } from 'zod';
import { optionalText, text } from './common';

/** An https URL or an empty string ("not configured": the link is not rendered). */
const optionalHttpsUrl = z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(500)]);
/** Public tag / pixel IDs: restricted charset so they are safe to embed in scripts. */
const publicId = z
  .string()
  .trim()
  .max(64)
  .regex(/^[A-Za-z0-9_-]*$/);
const verificationCode = z
  .string()
  .trim()
  .max(128)
  .regex(/^[A-Za-z0-9_=.:-]*$/);

const pixel = z.object({ id: publicId, enabled: z.boolean() });

/**
 * `site_settings.data`. Readable by anyone (anon), so it must never contain secrets
 * or private recipients — those live in `private_settings`.
 */
export const siteSettingsSchema = z.object({
  siteName: text(60),
  /** Legal name shown exactly in the footer and on every legal page. */
  legalName: text(200),
  address: z.object({
    text: optionalText(300),
    show: z.boolean(),
  }),
  emails: z.object({
    general: z.email(),
    privacy: z.email(),
    security: z.email(),
  }),
  /** E.164 phone number for WhatsApp, or empty. */
  whatsapp: z.union([z.literal(''), z.string().regex(/^\+[1-9]\d{6,14}$/)]),
  bookingUrl: optionalHttpsUrl,
  socials: z.object({
    linkedin: optionalHttpsUrl,
    instagram: optionalHttpsUrl,
    facebook: optionalHttpsUrl,
    x: optionalHttpsUrl,
    tiktok: optionalHttpsUrl,
    youtube: optionalHttpsUrl,
  }),
  features: z.object({
    floatingContact: z.boolean(),
    teamSection: z.boolean(),
    /** Insights link in nav/footer; still hidden while no article is published. */
    insights: z.boolean(),
  }),
  /** Response time shown in the copy, per language. */
  responseTime: z.object({ en: text(60), es: text(60) }),
  tracking: z.object({
    /** Logs events to the console instead of sending them. */
    testMode: z.boolean(),
    consentMode: z.enum(['opt-in', 'us-opt-out']),
    /** Shows "Your privacy choices" in the footer. */
    usPrivacyChoices: z.boolean(),
    gtm: pixel,
    ga4: pixel,
    googleAds: pixel.extend({ conversionLabel: publicId }),
    metaPixel: pixel,
    tiktok: pixel,
    linkedin: pixel,
    clarity: pixel,
  }),
  verification: z.object({
    google: verificationCode,
    bing: verificationCode,
    meta: verificationCode,
  }),
});
export type SiteSettingsData = z.infer<typeof siteSettingsSchema>;

/** `private_settings.data`: never readable by anon; read on the server with the secret key. */
export const privateSettingsSchema = z.object({
  leadRecipients: z.array(z.email()).max(10),
});
export type PrivateSettingsData = z.infer<typeof privateSettingsSchema>;
