import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * submitLead success path with every boundary mocked (SA-005, SA-010): the lead is always stored
 * and the internal notification always goes out; the visitor auto-reply only with a verified
 * Turnstile token and under the global hourly cap; the browser-binding cookie only with
 * marketing consent and no GPC.
 */

vi.mock('server-only', () => ({}));

const state = {
  headers: new Headers(),
  cookies: new Map<string, string>(),
  setCookies: [] as { name: string; value: string; options: Record<string, unknown> }[],
  afterCallbacks: [] as (() => Promise<void> | void)[],
  rpcCalls: [] as { keys: string[]; limits: number[] }[],
  /** Index returned for the auto-reply cap RPC (-1 = allowed). */
  capResult: -1 as number,
  capError: false,
  inserted: [] as Record<string, unknown>[],
  turnstile: { ok: true } as { ok: boolean; reason?: string },
};

type SentEmail = { kind: string; to: string[]; content: { text: string } };
const sendEmail = vi.fn<(options: SentEmail) => Promise<string>>(async () => 'sent');
const verifyTurnstile = vi.fn<(options: unknown) => Promise<typeof state.turnstile>>(
  async () => state.turnstile,
);

vi.mock('next/headers', () => ({
  headers: async () => state.headers,
  cookies: async () => ({
    get: (name: string) =>
      state.cookies.has(name) ? { name, value: state.cookies.get(name) } : undefined,
    set: (name: string, value: string, options: Record<string, unknown>) => {
      state.setCookies.push({ name, value, options });
    },
  }),
}));
vi.mock('next/server', () => ({
  after: (callback: () => Promise<void> | void) => {
    state.afterCallbacks.push(callback);
  },
}));
vi.mock('@/lib/content', () => ({
  getSettings: async () => ({
    legalName: 'Worldwide Asset Liquidity & Ledger Exchange LLC',
    emails: { general: 'hello@walleflow.com' },
  }),
}));
vi.mock('@/lib/i18n/navigation', () => ({
  getPathname: ({ locale }: { locale: string }) => (locale === 'es' ? '/es/legal/privacidad' : '/legal/privacy'),
}));
vi.mock('@/lib/email/send', () => ({ sendEmail: (options: never) => sendEmail(options) }));
vi.mock('@/lib/security/turnstile', () => ({
  TURNSTILE_LEAD_ACTION: 'lead',
  verifyTurnstile: (options: unknown) => verifyTurnstile(options),
}));
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    rpc: async (_name: string, args: { p_keys: string[]; p_limits: number[] }) => {
      state.rpcCalls.push({ keys: args.p_keys, limits: args.p_limits });
      if (args.p_keys[0] === 'lead:auto-reply:global') {
        return state.capError
          ? { data: null, error: { code: 'XX000' } }
          : { data: state.capResult, error: null };
      }
      return { data: -1, error: null };
    },
    from: (table: string) => ({
      insert: (row: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            state.inserted.push({ table, ...row });
            return { data: { id: '11111111-2222-4333-8444-555555555555' }, error: null };
          },
        }),
      }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: { data: { leadRecipients: ['team@walleflow.com'] } }, error: null }),
        }),
      }),
    }),
  }),
}));

const SALT = 'unit-test-salt-0123456789abcdef';
const EVENT_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const NUL = String.fromCharCode(0);

const { createLeadToken } = await import('@/lib/security/lead-token');
const { serializeConsent } = await import('@/lib/tracking/consent');
const { verifyLeadEventProof } = await import('@/lib/security/lead-event-proof');
const { submitLead } = await import('@/app/actions/lead');

function submission(fields: Record<string, unknown> = {}) {
  return {
    fields: {
      name: 'Visit evil.example today',
      email: 'victim@example.com',
      company: 'Sunset Boats',
      phone: '',
      businessType: 'rentals',
      monthlyVolume: '10k_50k',
      message: `Hi${NUL} there`,
      consentPrivacy: true,
      consentMarketing: true,
      ...fields,
    },
    token: createLeadToken(SALT, Date.now() - 10_000),
    website: '',
    turnstileToken: 'token',
    eventId: EVENT_ID,
    locale: 'en',
  };
}

async function runAfter() {
  for (const callback of state.afterCallbacks.splice(0)) await callback();
}

const kinds = () => sendEmail.mock.calls.map(([options]) => options.kind).sort();

beforeEach(() => {
  state.headers = new Headers({
    host: 'walle.test',
    origin: 'https://walle.test',
    'x-real-ip': '2001:db8:1:2::7',
    'user-agent': 'Vitest',
  });
  state.cookies = new Map();
  state.setCookies = [];
  state.afterCallbacks = [];
  state.rpcCalls = [];
  state.capResult = -1;
  state.capError = false;
  state.inserted = [];
  state.turnstile = { ok: true };
  sendEmail.mockClear();
  verifyTurnstile.mockClear();
  vi.stubEnv('IP_HASH_SALT', SALT);
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://walle.test');
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'turnstile-secret');
  vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'turnstile-site');
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('submitLead auto-reply (SA-005)', () => {
  it('with a verified Turnstile token: stores the lead, notifies the team and auto-replies', async () => {
    expect(await submitLead(submission())).toEqual({ status: 'success' });
    expect(verifyTurnstile).toHaveBeenCalledTimes(1);
    expect(state.inserted).toHaveLength(1);
    await runAfter();
    expect(kinds()).toEqual(['lead_auto_reply', 'lead_notification']);
    const reply = sendEmail.mock.calls.find(([options]) => options.kind === 'lead_auto_reply')?.[0];
    expect(reply?.to).toEqual(['victim@example.com']);
    // No visitor-supplied text in the auto-reply.
    expect(reply?.content.text).not.toContain('evil.example');
    expect(reply?.content.text.startsWith('Hello,')).toBe(true);
    // The global cap was consumed with its fixed key.
    expect(state.rpcCalls.at(-1)).toEqual({ keys: ['lead:auto-reply:global'], limits: [30] });
  });

  it('without Turnstile keys: lead stored, team notified, NO auto-reply', async () => {
    vi.stubEnv('TURNSTILE_SECRET_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '');
    expect(await submitLead(submission({}))).toEqual({ status: 'success' });
    expect(verifyTurnstile).not.toHaveBeenCalled();
    expect(state.inserted).toHaveLength(1);
    await runAfter();
    expect(kinds()).toEqual(['lead_notification']);
    expect(state.rpcCalls.some((call) => call.keys[0] === 'lead:auto-reply:global')).toBe(false);
  });

  it('a failed Turnstile check rejects the submission (nothing stored, nothing sent)', async () => {
    state.turnstile = { ok: false, reason: 'invalid' };
    expect(await submitLead(submission())).toEqual({ status: 'error', error: 'verification' });
    expect(state.inserted).toHaveLength(0);
    await runAfter();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('above the global hourly cap: no auto-reply, the notification still goes out', async () => {
    state.capResult = 0;
    expect(await submitLead(submission())).toEqual({ status: 'success' });
    await runAfter();
    expect(kinds()).toEqual(['lead_notification']);
    const logs = JSON.stringify((console.warn as unknown as { mock: { calls: unknown[] } }).mock.calls);
    expect(logs).toContain('global hourly cap');
    expect(logs).not.toContain('victim@example.com');
  });

  it('when the cap cannot be checked, the auto-reply is skipped (fails closed)', async () => {
    state.capError = true;
    expect(await submitLead(submission())).toEqual({ status: 'success' });
    await runAfter();
    expect(kinds()).toEqual(['lead_notification']);
  });

  it('stores a message with NUL instead of losing the lead (SA-008)', async () => {
    expect(await submitLead(submission())).toEqual({ status: 'success' });
    expect(state.inserted[0]?.message).toBe('Hi there');
  });

  it('groups the IPv6 client by /64 for the per-IP limit (SA-009)', async () => {
    await submitLead(submission());
    const first = state.rpcCalls[0]?.keys[0];
    state.headers.set('x-real-ip', '2001:db8:1:2:aaaa::9');
    state.cookies = new Map();
    await submitLead({ ...submission(), eventId: '1b4e28ba-2fa1-41d2-883f-0016d3cca427' });
    expect(state.rpcCalls.at(-1)?.keys[0]).toBe(first);
  });
});

describe('submitLead fields', () => {
  it('stores the E.164 phone built from the chosen country and the "other" detail', async () => {
    const fields = {
      phoneCountry: 'GB',
      phone: '20 7946 0958',
      businessType: 'other',
      businessTypeOther: '  Food truck ',
    };
    expect(await submitLead(submission(fields))).toEqual({ status: 'success' });
    expect(state.inserted[0]).toMatchObject({
      phone: '+442079460958',
      business_type: 'other',
      business_type_detail: 'Food truck',
    });
    await runAfter();
    const notification = sendEmail.mock.calls.find(([options]) => options.kind === 'lead_notification')?.[0];
    expect(notification?.content.text).toContain('Business type: Other: Food truck');
    expect(notification?.content.text).toContain('Phone: +442079460958');
  });

  it('does not send the detail column for the other business types', async () => {
    expect(await submitLead(submission({ businessType: 'retail', businessTypeOther: 'ignored' }))).toEqual({
      status: 'success',
    });
    expect(state.inserted[0]).not.toHaveProperty('business_type_detail');
  });

  it('rejects "other" without a detail under its own key (nothing stored)', async () => {
    expect(await submitLead(submission({ businessType: 'other', businessTypeOther: ' ' }))).toEqual({
      status: 'invalid',
      fields: { businessTypeOther: 'businessTypeOther' },
    });
    expect(state.inserted).toHaveLength(0);
  });
});

describe('submitLead browser binding cookie (SA-010)', () => {
  const marketing = (value: boolean) =>
    serializeConsent({ analytics: true, marketing: value }, '1.0/1.0');

  it('is set (httpOnly, Lax, 2 h) for this event with marketing consent', async () => {
    state.cookies.set('walle_consent', marketing(true));
    await submitLead(submission());
    expect(state.setCookies).toHaveLength(1);
    const [cookie] = state.setCookies;
    expect(cookie?.name).toBe('walle_lead');
    expect(verifyLeadEventProof(cookie?.value, SALT, EVENT_ID)).toBe(true);
    expect(cookie?.options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 7200 });
  });

  it('is not set without marketing consent or with GPC', async () => {
    state.cookies.set('walle_consent', marketing(false));
    await submitLead(submission());
    state.cookies.set('walle_consent', marketing(true));
    state.headers.set('sec-gpc', '1');
    await submitLead({ ...submission(), eventId: '1b4e28ba-2fa1-41d2-883f-0016d3cca427' });
    expect(state.setCookies).toHaveLength(0);
  });
});
