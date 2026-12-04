import { describe, expect, it } from 'vitest';
import { defaultSiteSettings } from '@/content/defaults/settings';
import { buildAdminCsp, buildCsp, integrationHosts, TURNSTILE_ORIGIN } from '@/lib/security/csp';
import { integrationKeys, type IntegrationKey, type TrackingSettings } from '@/lib/tracking/config';

const validIds: Record<IntegrationKey, string> = {
  gtm: 'GTM-ABC123',
  ga4: 'G-ABCDE12345',
  googleAds: 'AW-123456789',
  metaPixel: '123456789012345',
  tiktok: 'CABCDEF123456789',
  linkedin: '1234567',
  clarity: 'abcdef1234',
};

const options = { dev: false, supabaseUrl: 'https://ref.supabase.co', turnstile: false };

function only(key: IntegrationKey | null, enabled = true): TrackingSettings {
  const tracking = structuredClone(defaultSiteSettings.tracking);
  if (key) Object.assign(tracking[key], { id: validIds[key], enabled });
  return tracking;
}

function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp.split('; ').map((part) => {
      const [name = '', ...values] = part.split(' ');
      return [name, values];
    }),
  );
}

const allHosts = new Set(
  Object.values(integrationHosts).flatMap((table) => Object.values(table).flat()),
);

describe('buildCsp', () => {
  it('base policy: self only, Supabase for images/connect, strict defaults', () => {
    const csp = directives(buildCsp(only(null), options));
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('script-src')).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://ref.supabase.co']);
    expect(csp.get('connect-src')).toEqual(["'self'", 'https://ref.supabase.co']);
    expect(csp.get('frame-src')).toEqual(["'none'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    for (const host of allHosts) expect(buildCsp(only(null), options)).not.toContain(host);
  });

  it("adds 'unsafe-eval' only in development", () => {
    expect(directives(buildCsp(only(null), { ...options, dev: true })).get('script-src')).toContain(
      "'unsafe-eval'",
    );
    expect(buildCsp(only(null), options)).not.toContain('unsafe-eval');
  });

  it('adds Turnstile to script-src and frame-src when configured', () => {
    const csp = directives(buildCsp(only(null), { ...options, turnstile: true }));
    expect(csp.get('script-src')).toContain(TURNSTILE_ORIGIN);
    expect(csp.get('frame-src')).toEqual([TURNSTILE_ORIGIN]);
  });

  for (const key of integrationKeys) {
    it(`${key}: hosts only while enabled with a valid ID`, () => {
      const on = directives(buildCsp(only(key), options));
      for (const [directive, hosts] of Object.entries(integrationHosts[key])) {
        for (const host of hosts) expect(on.get(directive), `${key} ${directive}`).toContain(host);
      }
      const off = buildCsp(only(key, false), options);
      expect(off).toBe(buildCsp(only(null), options));
      const noId = structuredClone(defaultSiteSettings.tracking);
      Object.assign(noId[key], { id: '', enabled: true });
      expect(buildCsp(noId, options)).toBe(buildCsp(only(null), options));
    });
  }

  it('never duplicates a host', () => {
    const tracking = structuredClone(defaultSiteSettings.tracking);
    for (const key of integrationKeys)
      Object.assign(tracking[key], { id: validIds[key], enabled: true });
    for (const [, values] of directives(buildCsp(tracking, options))) {
      expect(new Set(values).size).toBe(values.length);
    }
  });
});

describe('buildAdminCsp', () => {
  it('has no third party except Supabase and Turnstile', () => {
    const csp = buildAdminCsp({ ...options, turnstile: true });
    for (const host of allHosts) expect(csp).not.toContain(host);
    expect(csp).toContain('https://ref.supabase.co');
    expect(csp).toContain(TURNSTILE_ORIGIN);
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
