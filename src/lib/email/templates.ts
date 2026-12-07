import en from '@/messages/en/contact.json';
import es from '@/messages/es/contact.json';
import type { BusinessType, MonthlyVolume } from '@/lib/validation/lead';
import type { Attribution } from '@/lib/validation/lead-attribution';
import { attributionKeys } from '@/lib/validation/lead-attribution';
import { escapeHtml, fill, headerText, safeHttpUrl } from './escape';

/*
 * Transactional email templates (docs/03 · Correos). Plain functions returning
 * `{ subject, html, text }`: no template dependency. EVERY user-provided value goes through
 * escapeHtml() in the HTML and headerText() in the subject. Copy comes from the `contact`
 * message namespace. Brand: forest band with the "walle" logotype (Lato 900, lowercase),
 * cream page, white card. Email clients need inline styles and tables.
 */

export type EmailLocale = 'en' | 'es';

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const messages = { en, es } as const;

const colors = {
  forest: '#0B4740',
  cream: '#F5F2EA',
  white: '#FFFFFF',
  ink: '#15211F',
  muted: '#5E6D69',
  teal: '#2FB08E',
  mist: '#E8EFEA',
} as const;

const FONT = "Lato, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export function businessTypeLabel(key: BusinessType, locale: EmailLocale = 'en'): string {
  return messages[locale].options.businessType[key];
}

export function monthlyVolumeLabel(key: MonthlyVolume, locale: EmailLocale = 'en'): string {
  return messages[locale].options.monthlyVolume[key];
}

interface LayoutOptions {
  lang: EmailLocale;
  title: string;
  preheader: string;
  body: string;
  footer: string;
}

function layout({ lang, title, preheader, body, footer }: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:${colors.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${colors.cream};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
<tr><td style="background-color:${colors.forest};border-radius:20px 20px 0 0;padding:28px 36px;">
<span style="font-family:${FONT};font-size:30px;font-weight:900;letter-spacing:-0.03em;line-height:1;color:${colors.white};">walle</span>
</td></tr>
<tr><td style="background-color:${colors.white};border-radius:0 0 20px 20px;padding:36px;font-family:${FONT};font-size:16px;line-height:1.6;color:${colors.ink};">
${body}
</td></tr>
<tr><td style="padding:24px 36px;font-family:${FONT};font-size:13px;line-height:1.5;color:${colors.muted};">
${footer}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

const paragraph = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;

// ---------------------------------------------------------------------------
// Auto-reply to the lead, in the lead's language.
// ---------------------------------------------------------------------------

/**
 * The auto-reply carries NO visitor-supplied text (SA-005): its recipient is whatever address
 * was typed in the form, so a personalised greeting would let anyone send Walle-branded mail
 * with their own words to a third party. Generic greeting only.
 */
export interface AutoReplyData {
  locale: EmailLocale;
  legalName: string;
  /** Absolute URL of the localized Privacy Policy. */
  privacyUrl: string;
}

export function leadAutoReplyEmail(data: AutoReplyData): EmailContent {
  const copy = messages[data.locale].email.autoReply;
  const greeting = copy.greeting;
  const privacyUrl = safeHttpUrl(data.privacyUrl);

  const body = [
    paragraph(escapeHtml(greeting)),
    paragraph(escapeHtml(copy.body)),
    paragraph(escapeHtml(copy.more)),
    `<p style="margin:24px 0 0;font-weight:700;color:${colors.forest};">${escapeHtml(copy.signature)}</p>`,
  ].join('\n');

  const privacyLink = privacyUrl
    ? `<a href="${escapeHtml(privacyUrl)}" style="color:${colors.forest};text-decoration:underline;">${escapeHtml(copy.privacy)}</a>`
    : escapeHtml(copy.privacy);
  const footer = `${escapeHtml(data.legalName)} · ${escapeHtml(copy.location)}<br>${privacyLink}`;

  const text = [
    greeting,
    '',
    copy.body,
    '',
    copy.more,
    '',
    copy.signature,
    '',
    '--',
    `${data.legalName} · ${copy.location}`,
    privacyUrl ? `${copy.privacy}: ${privacyUrl}` : copy.privacy,
  ].join('\n');

  return {
    subject: headerText(copy.subject),
    html: layout({
      lang: data.locale,
      title: escapeHtml(copy.subject),
      preheader: escapeHtml(copy.body),
      body,
      footer,
    }),
    text,
  };
}

// ---------------------------------------------------------------------------
// Internal notification to the lead recipients (English, docs/03 subject format).
// ---------------------------------------------------------------------------

export interface LeadNotificationData {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company: string;
  businessType: BusinessType;
  /** What the visitor typed for `other` (visitor text: escaped like every other field). */
  businessTypeOther?: string | null;
  monthlyVolume: MonthlyVolume;
  message?: string | null;
  consentMarketing: boolean;
  locale: EmailLocale;
  sourcePath?: string | null;
  landingSlug?: string | null;
  attribution: Attribution;
  /** Absolute URL of `/admin/leads/{id}`. */
  adminUrl: string;
  legalName: string;
}

export function leadNotificationEmail(data: LeadNotificationData): EmailContent {
  const copy = messages.en.email.notification;
  // "Other: <detail>" when the visitor described an unlisted type; the plain label otherwise.
  const businessType =
    data.businessType === 'other' && data.businessTypeOther
      ? fill(copy.otherBusinessType, { detail: headerText(data.businessTypeOther, 80) })
      : businessTypeLabel(data.businessType);
  const monthlyVolume = monthlyVolumeLabel(data.monthlyVolume);
  const none = copy.none;

  const subject = headerText(
    fill(copy.subject, {
      company: headerText(data.company, 120),
      businessType,
      monthlyVolume,
    }),
    250,
  );

  const attribution = attributionKeys
    .filter((key) => data.attribution[key])
    .map((key) => `${key}=${data.attribution[key] ?? ''}`);

  const rows: [string, string][] = [
    [copy.fields.name, data.name],
    [copy.fields.email, data.email],
    [copy.fields.company, data.company],
    [copy.fields.phone, data.phone || none],
    [copy.fields.businessType, businessType],
    [copy.fields.monthlyVolume, monthlyVolume],
    [copy.fields.message, data.message || none],
    [copy.fields.consentMarketing, data.consentMarketing ? copy.yes : copy.no],
    [copy.fields.locale, data.locale.toUpperCase()],
    [copy.fields.sourcePath, data.sourcePath || none],
    [copy.fields.landingSlug, data.landingSlug || none],
    [copy.fields.attribution, attribution.length > 0 ? attribution.join('\n') : none],
  ];

  const tableRows = rows
    .map(
      ([label, value]) => `<tr>
<td valign="top" style="padding:10px 16px 10px 0;border-top:1px solid ${colors.mist};font-size:13px;font-weight:700;color:${colors.muted};white-space:nowrap;">${escapeHtml(label)}</td>
<td valign="top" style="padding:10px 0;border-top:1px solid ${colors.mist};font-size:15px;color:${colors.ink};white-space:pre-wrap;word-break:break-word;">${escapeHtml(value)}</td>
</tr>`,
    )
    .join('\n');

  const adminUrl = safeHttpUrl(data.adminUrl);
  const button = adminUrl
    ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0 8px;"><tr><td style="background-color:${colors.forest};border-radius:999px;">
<a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:15px;font-weight:700;color:${colors.white};text-decoration:none;">${escapeHtml(copy.open)}</a>
</td></tr></table>`
    : '';

  const body = [
    `<h1 style="margin:0 0 8px;font-size:26px;line-height:1.2;font-weight:900;letter-spacing:-0.02em;color:${colors.ink};">${escapeHtml(copy.heading)}</h1>`,
    `<p style="margin:0 0 24px;font-size:15px;color:${colors.muted};">${escapeHtml(data.company)} · ${escapeHtml(businessType)} · ${escapeHtml(monthlyVolume)}</p>`,
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${tableRows}</table>`,
    button,
    `<p style="margin:16px 0 0;font-size:13px;color:${colors.muted};">${escapeHtml(copy.replyHint)}</p>`,
  ].join('\n');

  const text = [
    copy.heading,
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    '',
    adminUrl ? `${copy.open}: ${adminUrl}` : '',
    copy.replyHint,
  ].join('\n');

  return {
    subject,
    html: layout({
      lang: 'en',
      title: escapeHtml(subject),
      preheader: escapeHtml(subject),
      body,
      footer: escapeHtml(data.legalName),
    }),
    text,
  };
}
