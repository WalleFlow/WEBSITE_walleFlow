import { describe, expect, it } from 'vitest';
import { defaultSiteSettings } from '@/content/defaults/settings';
import {
  buildAdminCsp,
  buildCsp,
  CSP_ENFORCE_HEADER,
  CSP_REPORT_ONLY_HEADER,
  cspHeaderName,
  generateNonce,
  integrationHosts,
  isValidNonce,
  safeSource,
  TURNSTILE_ORIGIN,
} from '@/lib/security/csp';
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

const NONCE = 'dGVzdC1ub25jZS0xMjM0NQ==';
const options = {
  dev: false,
  supabaseUrl: 'https://ref.supabase.co',
  turnstile: false,
  nonce: NONCE,
};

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

/** Header-safety invariant: no quotes except around keywords/nonce, no newline, no comma. */
function expectHeaderSafe(csp: string) {
  expect(csp).not.toMatch(/[\r\n\t,"]/);
  for (const [name, values] of directives(csp)) {
    expect(name).toMatch(/^[a-z-]+$/);
    for (const value of values) expect(safeSource(value), `${name} ${value}`).toBe(value);
  }
}

describe('buildCsp', () => {
  it('base policy: nonce + strict-dynamic, self only, Supabase for images/connect', () => {
    const csp = directives(buildCsp(only(null), options));
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('script-src')).toEqual(["'self'", `'nonce-${NONCE}'`, "'strict-dynamic'"]);
    expect(csp.get('style-src')).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://ref.supabase.co']);
    expect(csp.get('font-src')).toEqual(["'self'"]);
    expect(csp.get('connect-src')).toEqual(["'self'", 'https://ref.supabase.co']);
    expect(csp.get('frame-src')).toEqual(["'none'"]);
    expect(csp.get('manifest-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('upgrade-insecure-requests')).toEqual([]);
    for (const host of allHosts) expect(buildCsp(only(null), options)).not.toContain(host);
  });

  it("production script-src never has 'unsafe-inline' or 'unsafe-eval'", () => {
    const tracking = structuredClone(defaultSiteSettings.tracking);
    for (const key of integrationKeys)
      Object.assign(tracking[key], { id: validIds[key], enabled: true });
    for (const csp of [
      buildCsp(tracking, { ...options, turnstile: true }),
      buildAdminCsp({ ...options, turnstile: true }),
    ]) {
      const script = directives(csp).get('script-src') ?? [];
      expect(script).not.toContain("'unsafe-inline'");
      expect(script).not.toContain("'unsafe-eval'");
      expect(script).toContain(`'nonce-${NONCE}'`);
      expect(script).toContain("'strict-dynamic'");
    }
  });

  it("adds 'unsafe-eval' only in development, and drops upgrade-insecure-requests there", () => {
    const dev = directives(buildCsp(only(null), { ...options, dev: true }));
    expect(dev.get('script-src')).toContain("'unsafe-eval'");
    expect(dev.has('upgrade-insecure-requests')).toBe(false);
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

  it('every table host is a valid source (nothing is silently dropped)', () => {
    for (const host of allHosts) expect(safeSource(host)).toBe(host);
  });
});

describe('injection resistance', () => {
  const attacks = [
    "abc'; script-src *",
    'abc def',
    'abc;default-src *',
    "abc\nscript-src 'unsafe-inline'",
    "x' 'unsafe-inline",
    '',
    'short',
    'a'.repeat(200),
  ];

  for (const nonce of attacks) {
    it(`drops an invalid nonce: ${JSON.stringify(nonce.slice(0, 30))}`, () => {
      const csp = buildCsp(only(null), { ...options, nonce });
      expectHeaderSafe(csp);
      expect(csp).not.toContain('nonce-');
      expect(directives(csp).get('script-src')).toEqual(["'self'", "'strict-dynamic'"]);
    });
  }

  const urls = [
    "https://ref.supabase.co'; script-src *",
    'https://ref.supabase.co/;script-src',
    'javascript:alert(1)',
    'https://evil host.co',
    'not a url',
    'https://ref.supabase.co\nscript-src *',
    'https://user:pass@ref.supabase.co',
  ];

  for (const supabaseUrl of urls) {
    it(`Supabase URL never smuggles directives: ${JSON.stringify(supabaseUrl)}`, () => {
      const csp = buildCsp(only(null), { ...options, supabaseUrl });
      expectHeaderSafe(csp);
      expect(csp.split('; ').filter((part) => part.startsWith('script-src'))).toHaveLength(1);
      expect(directives(csp).get('script-src')).toEqual([
        "'self'",
        `'nonce-${NONCE}'`,
        "'strict-dynamic'",
      ]);
      expect(csp).not.toContain('*;');
    });
  }

  it('hostile tracking IDs never reach the header (only table hosts do)', () => {
    const tracking = structuredClone(defaultSiteSettings.tracking);
    for (const key of integrationKeys) {
      Object.assign(tracking[key], { id: "X'; script-src * 'unsafe-inline", enabled: true });
    }
    const csp = buildCsp(tracking, options);
    expectHeaderSafe(csp);
    expect(csp).toBe(buildCsp(only(null), options));
  });

  it('safeSource rejects paths, quotes, separators and unknown keywords', () => {
    for (const bad of [
      'https://a.com/path',
      'https://a.com;',
      "'unsafe-hashes'",
      "'nonce-'",
      '*',
      'https:',
      'https://*.',
      'ftp://a.com',
      'https://a.com,b.com',
    ]) {
      expect(safeSource(bad), bad).toBeNull();
    }
    expect(safeSource('https://*.clarity.ms')).toBe('https://*.clarity.ms');
    expect(safeSource('http://localhost:54321')).toBe('http://localhost:54321');
  });
});

describe('nonce', () => {
  it('generateNonce: 128-bit base64, valid and unique', () => {
    const seen = new Set<string>();
    for (let index = 0; index < 200; index += 1) {
      const nonce = generateNonce();
      expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/);
      expect(isValidNonce(nonce)).toBe(true);
      seen.add(nonce);
    }
    expect(seen.size).toBe(200);
  });
});

describe('buildAdminCsp', () => {
  it('has no third party except Supabase and Turnstile, and keeps the nonce', () => {
    const csp = buildAdminCsp({ ...options, turnstile: true });
    for (const host of allHosts) expect(csp).not.toContain(host);
    expect(csp).toContain('https://ref.supabase.co');
    expect(csp).toContain(TURNSTILE_ORIGIN);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(directives(csp).get('script-src')).toEqual([
      "'self'",
      `'nonce-${NONCE}'`,
      "'strict-dynamic'",
      TURNSTILE_ORIGIN,
    ]);
    expectHeaderSafe(csp);
  });
});

describe('cspHeaderName', () => {
  it('enforces unless CSP_REPORT_ONLY=1', () => {
    expect(cspHeaderName(undefined)).toBe(CSP_ENFORCE_HEADER);
    expect(cspHeaderName('')).toBe(CSP_ENFORCE_HEADER);
    expect(cspHeaderName('0')).toBe(CSP_ENFORCE_HEADER);
    expect(cspHeaderName('true')).toBe(CSP_ENFORCE_HEADER);
    expect(cspHeaderName('1')).toBe(CSP_REPORT_ONLY_HEADER);
  });
});
