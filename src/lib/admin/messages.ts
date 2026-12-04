import audit from '@/messages-admin/es/audit.json';
import auth from '@/messages-admin/es/auth.json';
import common from '@/messages-admin/es/common.json';
import content from '@/messages-admin/es/content.json';
import dashboard from '@/messages-admin/es/dashboard.json';
import faqs from '@/messages-admin/es/faqs.json';
import fields from '@/messages-admin/es/fields.json';
import landings from '@/messages-admin/es/landings.json';
import leads from '@/messages-admin/es/leads.json';
import legal from '@/messages-admin/es/legal.json';
import media from '@/messages-admin/es/media.json';
import nav from '@/messages-admin/es/nav.json';
import posts from '@/messages-admin/es/posts.json';
import seo from '@/messages-admin/es/seo.json';
import settings from '@/messages-admin/es/settings.json';
import system from '@/messages-admin/es/system.json';
import tracking from '@/messages-admin/es/tracking.json';
import users from '@/messages-admin/es/users.json';

/**
 * Admin interface strings (Spanish only). Kept apart from `src/messages` because the
 * public catalog enforces EN/ES parity. Static imports: client islands import only the
 * namespaces they use.
 */
export const adminMessages = {
  audit,
  auth,
  common,
  content,
  dashboard,
  faqs,
  fields,
  landings,
  leads,
  legal,
  media,
  nav,
  posts,
  seo,
  settings,
  system,
  tracking,
  users,
} as const;

export type AdminMessages = typeof adminMessages;

/** Replaces `{name}` placeholders. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Spanish message for an action error code (falls back to the generic one). */
export function errorMessage(code: string | undefined): string {
  const errors: Record<string, string> = common.errors;
  return (code && errors[code]) || common.errors.generic;
}

const dateFormatter = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});
const dayFormatter = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeZone: 'America/New_York',
});

/** Dates in the admin are shown in Miami time (the company's time zone). */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return common.none;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? common.none : dateFormatter.format(date);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return common.none;
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(date.getTime()) ? common.none : dayFormatter.format(date);
}
