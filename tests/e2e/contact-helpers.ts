import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import en from '../../src/messages/en/contact.json' with { type: 'json' };
import es from '../../src/messages/es/contact.json' with { type: 'json' };
import { leadRateLimitKeys } from '../../src/lib/security/hash';
import type { Database } from '../../src/lib/supabase/database.types';

/*
 * Contact e2e helpers. The secret key and the salt are read from .env.local into this process
 * only (never printed). Test leads use @e2e.walleflow.test addresses and IPv6 documentation
 * addresses (2001:db8::/32) sent as x-forwarded-for, so each test has its own rate-limit bucket.
 */

export const E2E_DOMAIN = 'e2e.walleflow.test';
export const messages = { en, es } as const;
export type Locale = keyof typeof messages;

export const contactPath: Record<Locale, string> = { en: '/contact', es: '/es/contacto' };

function loadEnv() {
  if (!process.env.SUPABASE_SECRET_KEY && existsSync('.env.local')) process.loadEnvFile('.env.local');
}

let client: SupabaseClient<Database> | null = null;

export function db(): SupabaseClient<Database> {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase server env is missing (.env.local)');
  client ??= createClient<Database>(url, key, { auth: { persistSession: false } });
  return client;
}

function salt(): string {
  loadEnv();
  const value = process.env.IP_HASH_SALT;
  if (!value) throw new Error('IP_HASH_SALT is missing (.env.local)');
  return value;
}

export interface TestIdentity {
  email: string;
  ip: string;
}

export function identity(tag: string): TestIdentity {
  const id = randomBytes(4).toString('hex');
  const ip = `2001:db8:e2e:${randomBytes(2).toString('hex')}::${randomBytes(2).toString('hex')}`;
  return { email: `${tag}-${Date.now()}-${id}@${E2E_DOMAIN}`, ip };
}

export function rateKeys(who: TestIdentity) {
  return leadRateLimitKeys(salt(), who.ip, who.email);
}

/** Removes the identity's leads and rate-limit hits. */
export async function cleanup(who: TestIdentity): Promise<void> {
  const keys = rateKeys(who);
  const [leads, hits] = await Promise.all([
    db().from('leads').delete().eq('email', who.email),
    db().from('rate_limit_hits').delete().in('key', [keys.ip, keys.email]),
  ]);
  expect(leads.error).toBeNull();
  expect(hits.error).toBeNull();
}

export async function leadsFor(email: string) {
  const { data, error } = await db().from('leads').select('*').eq('email', email);
  expect(error).toBeNull();
  return data ?? [];
}

export async function useIdentity(page: Page, who: TestIdentity) {
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': who.ip });
}

export interface FillOptions {
  name?: string;
  email?: string;
  company?: string;
  /** ISO2 value of the calling-code select (the form defaults to US). */
  phoneCountry?: string;
  phone?: string;
  businessType?: string;
  /** Only shown (and required) when businessType is `other`. */
  businessTypeOther?: string;
  monthlyVolume?: string;
  message?: string;
  consentPrivacy?: boolean;
  consentMarketing?: boolean;
}

export function form(page: Page, locale: Locale) {
  const t = messages[locale].form;
  return {
    name: page.getByLabel(t.name, { exact: true }),
    email: page.getByLabel(t.email, { exact: true }),
    company: page.getByLabel(t.company, { exact: true }),
    // The phone is a group: the legend labels the number input, the select has its own name.
    phoneCountry: page.getByLabel(t.phoneCountry, { exact: true }),
    phone: page.getByLabel(t.phone, { exact: true }),
    businessType: page.getByLabel(t.businessType, { exact: true }),
    businessTypeOther: page.getByLabel(t.businessTypeOther, { exact: true }),
    monthlyVolume: page.getByLabel(t.monthlyVolume, { exact: true }),
    message: page.getByLabel(t.message, { exact: true }),
    consentPrivacy: page.getByRole('checkbox', {
      name: locale === 'en' ? /Privacy Policy/ : /Política de privacidad/,
    }),
    consentMarketing: page.getByLabel(t.consentMarketing, { exact: true }),
    submit: page.getByRole('button', { name: t.submit }),
    honeypot: page.locator('input[name="website"]'),
    root: page.locator('form[data-variant]'),
  };
}

export async function fillLead(page: Page, locale: Locale, values: FillOptions) {
  const f = form(page, locale);
  if (values.name !== undefined) await f.name.fill(values.name);
  if (values.email !== undefined) await f.email.fill(values.email);
  if (values.company !== undefined) await f.company.fill(values.company);
  if (values.phoneCountry !== undefined) await f.phoneCountry.selectOption(values.phoneCountry);
  if (values.phone !== undefined) await f.phone.fill(values.phone);
  if (values.businessType !== undefined) await f.businessType.selectOption(values.businessType);
  if (values.businessTypeOther !== undefined) await f.businessTypeOther.fill(values.businessTypeOther);
  if (values.monthlyVolume !== undefined) await f.monthlyVolume.selectOption(values.monthlyVolume);
  if (values.message !== undefined) await f.message.fill(values.message);
  if (values.consentPrivacy) await f.consentPrivacy.check();
  if (values.consentMarketing) await f.consentMarketing.check();
}

export function validLead(who: TestIdentity): FillOptions {
  return {
    name: 'Ana Prueba',
    email: who.email,
    company: 'E2E Boats LLC',
    phone: '(305) 555-0100',
    businessType: 'rentals',
    monthlyVolume: '10k_50k',
    message: 'Automated test lead — safe to delete.',
    consentPrivacy: true,
    consentMarketing: true,
  };
}

/** Records `walle:lead` events in `window.__leadEvents`. Call before navigating. */
export async function captureLeadEvents(page: Page) {
  await page.addInitScript(() => {
    const store: unknown[] = [];
    Object.assign(window, { __leadEvents: store });
    window.addEventListener('walle:lead', (event) => store.push(event.detail));
  });
}

export async function leadEvents(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    () => (window as unknown as { __leadEvents: Record<string, unknown>[] }).__leadEvents,
  );
}

export function successText(locale: Locale, firstName: string, email: string) {
  return messages[locale].form.success.replace('{firstName}', firstName).replace('{email}', email);
}
