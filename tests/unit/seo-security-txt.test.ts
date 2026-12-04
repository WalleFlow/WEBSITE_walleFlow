import { describe, expect, it } from 'vitest';
import { buildSecurityTxt } from '@/lib/seo/security-txt';

describe('security.txt (RFC 9116)', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  const body = buildSecurityTxt({
    securityEmail: 'security@walleflow.com',
    canonicalUrl: 'https://walleflow.vercel.app/.well-known/security.txt',
    policyUrl: 'https://walleflow.vercel.app/security',
    now,
  });
  const fields = Object.fromEntries(
    body
      .trim()
      .split('\n')
      .map((line) => {
        const index = line.indexOf(': ');
        return [line.slice(0, index), line.slice(index + 2)];
      }),
  );

  it('has the required fields, one per line, ending with a newline', () => {
    expect(body.endsWith('\n')).toBe(true);
    expect(fields.Contact).toBe('mailto:security@walleflow.com');
    expect(fields['Preferred-Languages']).toBe('en, es');
    expect(fields.Canonical).toBe('https://walleflow.vercel.app/.well-known/security.txt');
    expect(fields.Policy).toBe('https://walleflow.vercel.app/security');
  });

  it('expires in the future and in less than a year (ISO 8601, UTC)', () => {
    expect(fields.Expires).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    const expires = new Date(String(fields.Expires));
    expect(expires.getTime()).toBeGreaterThan(now.getTime());
    expect(expires.getTime() - now.getTime()).toBeLessThan(365 * 86_400_000);
  });

  it('omits Policy when there is no page', () => {
    const noPolicy = buildSecurityTxt({
      securityEmail: 'security@walleflow.com',
      canonicalUrl: 'https://x.test/.well-known/security.txt',
      policyUrl: null,
      now,
    });
    expect(noPolicy).not.toContain('Policy:');
  });
});
