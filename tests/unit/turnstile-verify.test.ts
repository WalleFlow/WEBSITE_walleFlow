import { describe, expect, it, vi } from 'vitest';
import { TURNSTILE_SITEVERIFY_URL, verifyTurnstile } from '@/lib/security/turnstile';

function mockFetch(body: unknown, init: { status?: number; throws?: boolean } = {}) {
  return vi.fn<typeof fetch>(async () => {
    if (init.throws) throw new Error('network');
    return new Response(JSON.stringify(body), {
      status: init.status ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  });
}

const base = {
  secret: 'turnstile-secret',
  token: 'token-from-widget',
  remoteIp: '203.0.113.7',
  expectedAction: 'lead',
  allowedHostnames: ['walleflow.com', 'www.walleflow.com'],
  idempotencyKey: '6f1c3c8e-3f7a-4c1e-9c39-2a8d4c1b7e10',
};

describe('verifyTurnstile', () => {
  it('accepts a successful response for the right hostname and action', async () => {
    const fetchImpl = mockFetch({ success: true, hostname: 'walleflow.com', action: 'lead' });
    expect(await verifyTurnstile({ ...base, fetchImpl })).toEqual({ ok: true });

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(TURNSTILE_SITEVERIFY_URL);
    expect(init?.method).toBe('POST');
    const body = init?.body as URLSearchParams;
    expect(body.get('secret')).toBe('turnstile-secret');
    expect(body.get('response')).toBe('token-from-widget');
    expect(body.get('remoteip')).toBe('203.0.113.7');
    expect(body.get('idempotency_key')).toBe(base.idempotencyKey);
  });

  it('rejects a token issued for another hostname', async () => {
    const fetchImpl = mockFetch({ success: true, hostname: 'evil.example', action: 'lead' });
    expect(await verifyTurnstile({ ...base, fetchImpl })).toEqual({
      ok: false,
      reason: 'hostname_mismatch',
    });
  });

  it('rejects a token issued for another action', async () => {
    const fetchImpl = mockFetch({ success: true, hostname: 'walleflow.com', action: 'login' });
    expect(await verifyTurnstile({ ...base, fetchImpl })).toEqual({
      ok: false,
      reason: 'action_mismatch',
    });
  });

  it('rejects a failed verification and keeps the error codes', async () => {
    const fetchImpl = mockFetch({ success: false, 'error-codes': ['invalid-input-response'] });
    expect(await verifyTurnstile({ ...base, fetchImpl })).toEqual({
      ok: false,
      reason: 'rejected',
      codes: ['invalid-input-response'],
    });
  });

  it('fails closed on network errors, HTTP errors and malformed bodies', async () => {
    for (const fetchImpl of [
      mockFetch({}, { throws: true }),
      mockFetch({ success: true }, { status: 500 }),
      mockFetch({ unexpected: true }),
    ]) {
      expect(await verifyTurnstile({ ...base, fetchImpl })).toEqual({
        ok: false,
        reason: 'request_failed',
      });
    }
  });

  it('does not call Cloudflare without a token', async () => {
    const fetchImpl = mockFetch({ success: true, hostname: 'walleflow.com', action: 'lead' });
    expect(await verifyTurnstile({ ...base, token: undefined, fetchImpl })).toEqual({
      ok: false,
      reason: 'missing_token',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
