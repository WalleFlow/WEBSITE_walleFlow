import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => null }));
vi.mock('@/lib/content', () => ({
  getSettings: async () => ({ tracking: {} }),
  getLegalDocument: async () => ({ version: '1.0' }),
}));

const { defaultSiteSettings } = await import('@/content/defaults/settings');
const { serializeConsent } = await import('@/lib/tracking/consent');
const { handleTrack } = await import('@/lib/tracking/track-handler');
const { createLeadEventProof, verifyLeadEventProof } = await import(
  '@/lib/security/lead-event-proof'
);
const { createLeadToken } = await import('@/lib/security/lead-token');
const {
  buildMetaPayload,
  buildTikTokPayload,
  sha256,
  META_ENDPOINT,
  TIKTOK_ENDPOINT,
} = await import('@/lib/tracking/capi');
const route = await import('@/app/api/track/route');

type Deps = Parameters<typeof handleTrack>[1];

const EVENT_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const VERSION = '1.0/1.0';
const NOW = Date.parse('2026-12-04T12:00:00Z');
const SECRET = 'unit-test-secret-0123456789abcdef';
const PROOF = createLeadEventProof(SECRET, EVENT_ID) ?? '';

const tracking = {
  ...defaultSiteSettings.tracking,
  metaPixel: { id: '123456789012345', enabled: true },
  tiktok: { id: 'CABCDEF123456789', enabled: true },
  googleAds: { id: 'AW-123456789', conversionLabel: 'lead', enabled: true },
};

const lead = {
  email: ' Ana@Example.COM ',
  phone: '+13055550100',
  fbc: 'fb.1.1765000000000.AbC',
  fbp: null,
  ttclid: 'tt-1',
  sourcePath: '/lp/boats',
  createdAt: new Date(NOW - 60_000).toISOString(),
};

function deps(overrides: Partial<Deps> = {}) {
  const fetchImpl = vi.fn(async (url: string) =>
    url === TIKTOK_ENDPOINT ? Response.json({ code: 0 }) : Response.json({ events_received: 1 }),
  );
  const value: Deps = {
    tracking: async () => tracking,
    consentVersion: async () => VERSION,
    rateLimit: vi.fn(async () => ({ allowed: true as const, degraded: false })),
    verifyLeadProof: (proof, eventId) => verifyLeadEventProof(proof, SECRET, eventId),
    findLead: vi.fn(async () => lead),
    env: { metaToken: 'meta-token', tiktokToken: 'tiktok-token' },
    fetchImpl,
    now: () => NOW,
    log: vi.fn(),
    ...overrides,
  };
  return { deps: value, fetchImpl };
}

function request(
  body: unknown,
  options: {
    marketing?: boolean;
    origin?: string;
    gpc?: boolean;
    contentType?: string;
    version?: string;
    /** `walle_lead` cookie; defaults to a valid proof for EVENT_ID, null = absent. */
    proof?: string | null;
  } = {},
) {
  const consent = serializeConsent(
    { analytics: true, marketing: options.marketing ?? true },
    options.version ?? VERSION,
  );
  const headers: Record<string, string> = {
    host: 'walle.test',
    origin: options.origin ?? 'https://walle.test',
    'content-type': options.contentType ?? 'application/json',
    cookie: [
      `walle_consent=${consent}`,
      '_fbp=fb.1.1765000000000.123456',
      ...(options.proof === null ? [] : [`walle_lead=${options.proof ?? PROOF}`]),
    ].join('; '),
    'user-agent': 'Vitest',
    'x-real-ip': '203.0.113.7',
  };
  if (options.gpc) headers['sec-gpc'] = '1';
  return new Request('https://walle.test/api/track', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const valid = {
  event: 'generate_lead',
  event_id: EVENT_ID,
  event_source_url: 'https://walle.test/lp/boats?utm_source=x',
};

describe('/api/track route', () => {
  it.each(['GET', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'] as const)(
    '%s → 405 with Allow: POST',
    async (method) => {
      const response = route[method]();
      expect(response.status).toBe(405);
      expect(response.headers.get('allow')).toBe('POST');
    },
  );
});

describe('handleTrack validation', () => {
  it.each([
    ['not json', 'nope'],
    ['unknown event', { ...valid, event: 'page_view' }],
    ['bad uuid', { ...valid, event_id: '123' }],
    ['bad url', { ...valid, event_source_url: 'javascript:alert(1)' }],
    ['extra keys (no personal data accepted)', { ...valid, email: 'a@b.c' }],
  ])('400 on %s', async (_label, body) => {
    const { deps: d, fetchImpl } = deps();
    const response = await handleTrack(request(body), d);
    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('403 from another origin, 415 without JSON, 413 when too large', async () => {
    const { deps: d } = deps();
    expect((await handleTrack(request(valid, { origin: 'https://evil.test' }), d)).status).toBe(
      403,
    );
    expect((await handleTrack(request(valid, { contentType: 'text/plain' }), d)).status).toBe(415);
    expect((await handleTrack(request({ ...valid, pad: 'x'.repeat(5000) }), d)).status).toBe(413);
  });
});

describe('handleTrack consent and limits', () => {
  it('without marketing consent nothing is sent', async () => {
    const { deps: d, fetchImpl } = deps();
    const response = await handleTrack(request(valid, { marketing: false }), d);
    expect(response.status).toBe(202);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(d.findLead).not.toHaveBeenCalled();
  });

  it('GPC or an outdated consent version blocks sending', async () => {
    const { deps: d, fetchImpl } = deps();
    expect((await handleTrack(request(valid, { gpc: true }), d)).status).toBe(202);
    expect((await handleTrack(request(valid, { version: '0.9/1.0' }), d)).status).toBe(202);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('429 when the IP limit is hit; silent 200 for an already forwarded event', async () => {
    const ip = deps({ rateLimit: async () => ({ allowed: false, rule: 0 }) });
    expect((await handleTrack(request(valid), ip.deps)).status).toBe(429);
    const dup = deps({ rateLimit: async () => ({ allowed: false, rule: 1 }) });
    const response = await handleTrack(request(valid), dup.deps);
    expect(response.status).toBe(200);
    expect(dup.fetchImpl).not.toHaveBeenCalled();
  });

  it('unknown or old leads are not forwarded', async () => {
    const none = deps({ findLead: async () => null });
    expect((await handleTrack(request(valid), none.deps)).status).toBe(202);
    const old = deps({
      findLead: async () => ({ ...lead, createdAt: new Date(NOW - 3 * 3600_000).toISOString() }),
    });
    expect((await handleTrack(request(valid), old.deps)).status).toBe(202);
    expect(none.fetchImpl).not.toHaveBeenCalled();
    expect(old.fetchImpl).not.toHaveBeenCalled();
  });

  it('without tokens nothing leaves the server and nothing about the lead is returned', async () => {
    const { deps: d, fetchImpl } = deps({ env: {} });
    const response = await handleTrack(request(valid), d);
    expect(response.status).toBe(200);
    expect(fetchImpl).not.toHaveBeenCalled();
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ ok: true, forwarded: 0 });
    expect(text).not.toContain('user_data');
    expect(text).not.toContain(sha256('ana@example.com'));
  });
});

describe('handleTrack browser binding (SA-010)', () => {
  it('without the walle_lead cookie nothing is forwarded nor consumed', async () => {
    const { deps: d, fetchImpl } = deps();
    const response = await handleTrack(request(valid, { proof: null }), d);
    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ ok: true, forwarded: 0 });
    // The once-per-event limit is not touched, so the real browser can still forward later.
    expect(d.rateLimit).not.toHaveBeenCalled();
    expect(d.findLead).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it.each([
    ['a proof for another event', createLeadEventProof(SECRET, '1b4e28ba-2fa1-41d2-883f-0016d3cca427')],
    ['a proof signed with another key', createLeadEventProof('another-secret-0123456789', EVENT_ID)],
    ['a tampered MAC', `${PROOF.slice(0, -1)}${PROOF.endsWith('A') ? 'B' : 'A'}`],
    ['a min-time lead token (different context)', createLeadToken(SECRET)],
    ['garbage', 'x'],
  ])('rejects %s', async (_label, proof) => {
    const { deps: d, fetchImpl } = deps();
    const response = await handleTrack(request(valid, { proof: proof ?? 'x' }), d);
    expect(response.status).toBe(202);
    expect(d.rateLimit).not.toHaveBeenCalled();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('a successful forward never returns user data and expires the cookie', async () => {
    const { deps: d } = deps();
    const response = await handleTrack(request(valid), d);
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ ok: true, forwarded: 2 });
    expect(text).not.toContain('sha256');
    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('walle_lead=;');
    expect(setCookie).toContain('Max-Age=0');
    expect(setCookie).toContain('HttpOnly');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });
});

describe('lead event proof', () => {
  it('round-trips and is bound to the event id and the secret', () => {
    expect(PROOF.startsWith(`${EVENT_ID}.`)).toBe(true);
    expect(verifyLeadEventProof(PROOF, SECRET, EVENT_ID)).toBe(true);
    expect(verifyLeadEventProof(PROOF, SECRET, EVENT_ID.toUpperCase())).toBe(true);
    expect(verifyLeadEventProof(PROOF, 'other-secret-0123456789', EVENT_ID)).toBe(false);
    expect(verifyLeadEventProof(undefined, SECRET, EVENT_ID)).toBe(false);
    expect(createLeadEventProof(SECRET, 'not-a-uuid')).toBeNull();
  });
});

describe('handleTrack forwarding (mocked fetch)', () => {
  it('sends Meta CAPI and TikTok Events API with hashed contact data and the same event_id', async () => {
    const { deps: d, fetchImpl } = deps();
    const response = await handleTrack(request(valid), d);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: true, forwarded: 2 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    const calls = fetchImpl.mock.calls as unknown as [string, RequestInit][];
    const metaCall = calls.find(([url]) => url === META_ENDPOINT('123456789012345'));
    const tiktokCall = calls.find(([url]) => url === TIKTOK_ENDPOINT);
    if (!metaCall || !tiktokCall) throw new Error('missing call');

    // Tokens never in the URL.
    expect(metaCall[0]).not.toContain('meta-token');
    const meta = JSON.parse(String(metaCall[1].body));
    expect(meta.access_token).toBe('meta-token');
    expect(meta.data[0]).toMatchObject({
      event_name: 'Lead',
      event_id: EVENT_ID,
      action_source: 'website',
      event_source_url: valid.event_source_url,
      event_time: Math.floor(NOW / 1000),
      user_data: {
        client_ip_address: '203.0.113.7',
        client_user_agent: 'Vitest',
        fbc: lead.fbc,
        fbp: 'fb.1.1765000000000.123456',
        em: [sha256('ana@example.com')],
        ph: [sha256('13055550100')],
      },
    });
    expect(JSON.stringify(meta)).not.toContain('example.com');

    expect((tiktokCall[1].headers as Record<string, string>)['Access-Token']).toBe('tiktok-token');
    const tiktok = JSON.parse(String(tiktokCall[1].body));
    expect(tiktok).toMatchObject({
      event_source: 'web',
      event_source_id: 'CABCDEF123456789',
      data: [
        {
          event: 'SubmitForm',
          event_id: EVENT_ID,
          user: {
            email: sha256('ana@example.com'),
            phone: sha256('+13055550100'),
            ttclid: 'tt-1',
            ip: '203.0.113.7',
          },
          page: { url: valid.event_source_url },
        },
      ],
    });
  });

  it('a failing destination is logged without personal data and does not fail the request', async () => {
    const fetchImpl = vi.fn(async () => new Response('err', { status: 500 }));
    const log = vi.fn();
    const { deps: d } = deps({ fetchImpl, log });
    const response = await handleTrack(request(valid), d);
    expect(response.status).toBe(200);
    expect(log).toHaveBeenCalledWith('server event failed', { destination: 'meta', status: 500 });
    expect(JSON.stringify(log.mock.calls)).not.toContain('example.com');
  });

  it('a foreign event_source_url falls back to the lead page on this site', async () => {
    const { deps: d, fetchImpl } = deps({ env: { metaToken: 't' } });
    await handleTrack(request({ ...valid, event_source_url: 'https://evil.test/x' }), d);
    const calls = fetchImpl.mock.calls as unknown as [string, RequestInit][];
    const body = JSON.parse(String(calls[0]?.[1].body));
    expect(body.data[0].event_source_url).toBe('https://walle.test/lp/boats');
  });
});

describe('payload builders', () => {
  const base = {
    eventId: EVENT_ID,
    eventTime: 1,
    sourceUrl: 'https://walle.test/',
    ip: null,
    userAgent: null,
  };

  it('omit contact data when absent (no marketing consent path)', () => {
    expect(buildMetaPayload(base).data[0]?.user_data).toEqual({});
    expect(buildTikTokPayload(base, 'PIXEL').data[0]?.user).toEqual({});
  });

  it('adds test_event_code only when configured', () => {
    expect(buildMetaPayload(base, 'TEST1')).toMatchObject({ test_event_code: 'TEST1' });
    expect(buildMetaPayload(base)).not.toHaveProperty('test_event_code');
  });
});

beforeEach(() => {
  vi.clearAllMocks();
});
