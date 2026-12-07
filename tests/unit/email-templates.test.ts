import { describe, expect, it } from 'vitest';
import { escapeHtml, headerText } from '@/lib/email/escape';
import {
  leadAutoReplyEmail,
  leadNotificationEmail,
  type LeadNotificationData,
} from '@/lib/email/templates';

const XSS = `<script>alert("x")</script><img src=x onerror='alert(1)'>&`;

const hostile: LeadNotificationData = {
  id: '0b7c2d4e-1111-4222-8333-944455556666',
  name: `Eve ${XSS}`,
  email: `eve+${XSS}@e2e.walleflow.test`,
  phone: `+1305${XSS}`,
  company: `Evil\r\nBcc: victim@example.com ${XSS}`,
  businessType: 'restaurants',
  monthlyVolume: 'gt_250k',
  message: `Hello\n${XSS}`,
  consentMarketing: true,
  locale: 'es',
  sourcePath: `/es/contacto?${XSS}`,
  landingSlug: `promo-${XSS}`,
  attribution: { utm_source: XSS, gclid: XSS, referrer: `https://ref.example/${XSS}` },
  adminUrl: 'https://walleflow.com/admin/leads/0b7c2d4e-1111-4222-8333-944455556666',
  legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
};

function expectNoRawMarkup(html: string) {
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img');
  expect(html).not.toContain("onerror='");
  expect(html).toContain('&lt;script&gt;');
}

describe('escape helpers', () => {
  it('escapes HTML-significant characters', () => {
    expect(escapeHtml(`<a href="x" onclick='y'>&\``)).toBe(
      '&lt;a href&#61;&quot;x&quot; onclick&#61;&#39;y&#39;&gt;&amp;&#96;',
    );
  });

  it('makes header text single-line', () => {
    expect(headerText('a\r\nBcc: b c\td')).toBe('a Bcc: b c d');
    expect(headerText('x'.repeat(500), 10)).toHaveLength(10);
  });
});

describe('lead notification email', () => {
  const email = leadNotificationEmail(hostile);

  it('escapes hostile input in every field of the HTML', () => {
    expectNoRawMarkup(email.html);
    for (const field of ['Eve ', 'eve+', 'Evil', 'Hello', 'promo-', 'utm_source=', 'gclid=', 'https://ref.example/']) {
      expect(email.html).toContain(escapeHtml(field));
    }
    // Each hostile payload appears only in escaped form.
    const escaped = escapeHtml(XSS);
    expect(email.html.split(escaped).length - 1).toBeGreaterThanOrEqual(9);
  });

  it('uses the docs/03 subject format with English labels and no line breaks', () => {
    expect(email.subject.startsWith('New lead: Evil Bcc: victim@example.com')).toBe(true);
    expect(email.subject).toContain(' · Restaurant or bar · Over $250,000');
    expect(email.subject).not.toMatch(/[\r\n]/);
  });

  it('links to the lead in the admin and has a plain-text alternative', () => {
    expect(email.html).toContain(`href="${escapeHtml(hostile.adminUrl)}"`);
    expect(email.html).toContain('Open in admin');
    expect(email.text).toContain(`Open in admin: ${hostile.adminUrl}`);
    expect(email.text).toContain('Business type: Restaurant or bar');
    expect(email.text).toContain('Language: ES');
    expect(email.text).not.toContain('<table');
  });

  it('renders optional fields as a dash when absent', () => {
    const minimal = leadNotificationEmail({
      ...hostile,
      company: 'Sunset Boats',
      phone: null,
      message: null,
      sourcePath: null,
      landingSlug: null,
      attribution: {},
    });
    expect(minimal.subject).toBe('New lead: Sunset Boats · Restaurant or bar · Over $250,000');
    expect(minimal.text).toContain('Phone: —');
    expect(minimal.text).toContain('Attribution: —');
  });

  it('shows the escaped "other" detail in the subject, the summary and the rows', () => {
    const other = leadNotificationEmail({
      ...hostile,
      company: 'Sunset Boats',
      businessType: 'other',
      businessTypeOther: `Food truck ${XSS}`,
    });
    expectNoRawMarkup(other.html);
    expect(other.html).toContain(escapeHtml(`Other: Food truck ${XSS}`));
    expect(other.subject.startsWith('New lead: Sunset Boats · Other: Food truck <script>')).toBe(true);
    expect(other.subject).not.toMatch(/[\r\n]/);
    expect(other.text).toContain(`Business type: Other: Food truck ${XSS}`);
  });

  it('keeps the plain label when "other" has no detail (older leads)', () => {
    const other = leadNotificationEmail({ ...hostile, businessType: 'other', businessTypeOther: null });
    expect(other.text).toContain('Business type: Other (please specify)');
  });

  it('never turns a non-http admin URL into a link', () => {
    const email2 = leadNotificationEmail({ ...hostile, adminUrl: 'javascript:alert(1)' });
    expect(email2.html).not.toContain('javascript:');
  });
});

describe('lead auto-reply email', () => {
  const common = {
    legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
  };

  it('is in English for English leads', () => {
    const email = leadAutoReplyEmail({
      ...common,
      locale: 'en',
      privacyUrl: 'https://walleflow.com/legal/privacy',
    });
    expect(email.subject).toBe('We received your request');
    expect(email.html).toContain('<html lang="en">');
    expect(email.html).toContain('Hello,');
    expect(email.text.startsWith('Hello,\n')).toBe(true);
    expect(email.text).toContain('— The Walle team');
    expect(email.text).toContain('Privacy Policy: https://walleflow.com/legal/privacy');
    expect(email.html).toContain('Worldwide Asset Liquidity &amp; Ledger Exchange LLC');
    expect(email.html).toContain('href="https://walleflow.com/legal/privacy"');
  });

  it('is in Spanish for Spanish leads', () => {
    const email = leadAutoReplyEmail({
      ...common,
      locale: 'es',
      privacyUrl: 'https://walleflow.com/es/legal/privacidad',
    });
    expect(email.subject).toBe('Recibimos su solicitud');
    expect(email.html).toContain('<html lang="es">');
    expect(email.text.startsWith('Hola:\n')).toBe(true);
    expect(email.text).toContain('— El equipo de Walle');
    expect(email.html).toContain('Política de privacidad');
  });

  it('contains no visitor-supplied text (SA-005: no relay of attacker copy)', () => {
    // The template does not even accept a name: only the locale, legal name and privacy URL.
    const input = { ...common, locale: 'en', privacyUrl: 'https://walleflow.com/legal/privacy' } as const;
    const email = leadAutoReplyEmail({ ...input, name: 'Visit evil.example now' } as typeof input);
    expect(email.html).not.toContain('evil.example');
    expect(email.text).not.toContain('evil.example');
    expect(email.subject).not.toContain('evil.example');
    for (const locale of ['en', 'es'] as const) {
      const text = leadAutoReplyEmail({ ...input, locale }).text;
      expect(text).not.toMatch(/\{\w+\}/);
    }
  });
});
