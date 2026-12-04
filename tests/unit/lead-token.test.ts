import { describe, expect, it } from 'vitest';
import {
  LEAD_TOKEN_MAX_AGE_MS,
  checkLeadToken,
  createLeadToken,
} from '@/lib/security/lead-token';

const SECRET = 'unit-test-salt-0123456789abcdef';
const T0 = 1_765_000_000_000;

describe('lead token', () => {
  it('is valid after more than 2 s', () => {
    const token = createLeadToken(SECRET, T0);
    expect(token).toMatch(/^\d{13}\.[A-Za-z0-9_-]{43}$/);
    expect(checkLeadToken(token, SECRET, T0 + 2_001)).toBe('ok');
    expect(checkLeadToken(token, SECRET, T0 + 60 * 60 * 1_000)).toBe('ok');
  });

  it('is too fast at 2 s or less', () => {
    const token = createLeadToken(SECRET, T0);
    expect(checkLeadToken(token, SECRET, T0)).toBe('too_fast');
    expect(checkLeadToken(token, SECRET, T0 + 2_000)).toBe('too_fast');
  });

  it('expires after 2 h', () => {
    const token = createLeadToken(SECRET, T0);
    expect(checkLeadToken(token, SECRET, T0 + LEAD_TOKEN_MAX_AGE_MS)).toBe('expired');
    expect(checkLeadToken(token, SECRET, T0 + LEAD_TOKEN_MAX_AGE_MS + 1)).toBe('expired');
  });

  it('rejects tampered timestamps, signatures, other secrets and garbage', () => {
    const token = createLeadToken(SECRET, T0);
    const [ts, mac] = token.split('.') as [string, string];
    const olderTs = String(Number(ts) - 10_000);
    expect(checkLeadToken(`${olderTs}.${mac}`, SECRET, T0 + 3_000)).toBe('invalid');
    const flipped = (mac[0] === 'A' ? 'B' : 'A') + mac.slice(1);
    expect(checkLeadToken(`${ts}.${flipped}`, SECRET, T0 + 3_000)).toBe('invalid');
    expect(checkLeadToken(token, 'another-secret-0123456789abcdef', T0 + 3_000)).toBe('invalid');
    for (const garbage of ['', 'abc', `${ts}.`, `.${mac}`, `${ts}.${mac}.x`, `${ts}x.${mac}`]) {
      expect(checkLeadToken(garbage, SECRET, T0 + 3_000)).toBe('invalid');
    }
  });

  it('rejects a timestamp from the future', () => {
    const token = createLeadToken(SECRET, T0 + 60_000);
    expect(checkLeadToken(token, SECRET, T0)).toBe('invalid');
  });
});
