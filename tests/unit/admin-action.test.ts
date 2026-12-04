import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

vi.mock('server-only', () => ({}));
const requireStaff = vi.fn();
vi.mock('@/lib/auth/staff', () => ({ requireStaff }));

const { StaffAuthError } = await import('@/lib/auth/roles');
const { runStaffAction } = await import('@/lib/admin/action');

describe('runStaffAction', () => {
  it('checks the session before validating or running anything, defaulting to aal2', async () => {
    requireStaff.mockRejectedValueOnce(new StaffAuthError('unauthenticated'));
    const handler = vi.fn();
    const result = await runStaffAction({}, z.object({ id: z.string() }), { id: 'x' }, handler);
    expect(result).toEqual({ ok: false, error: 'unauthenticated' });
    expect(requireStaff).toHaveBeenLastCalledWith({ aal: 'aal2' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('returns mfa_required / forbidden without running the handler', async () => {
    const handler = vi.fn();
    requireStaff.mockRejectedValueOnce(new StaffAuthError('mfa_required'));
    expect(await runStaffAction({}, z.object({}), {}, handler)).toEqual({ ok: false, error: 'mfa_required' });
    requireStaff.mockRejectedValueOnce(new StaffAuthError('forbidden'));
    expect(await runStaffAction({ role: 'admin' }, z.object({}), {}, handler)).toEqual({ ok: false, error: 'forbidden' });
    expect(requireStaff).toHaveBeenLastCalledWith({ aal: 'aal2', role: 'admin' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('validates input with zod and reports field codes', async () => {
    requireStaff.mockResolvedValueOnce({ userId: 'u' });
    const result = await runStaffAction({}, z.object({ id: z.uuid() }), { id: 'nope' }, vi.fn());
    expect(result).toMatchObject({ ok: false, error: 'invalid', fields: { id: 'invalid_format' } });
  });

  it('hides unexpected errors behind db_error', async () => {
    requireStaff.mockResolvedValueOnce({ userId: 'u' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await runStaffAction({}, z.object({}), {}, async () => {
      throw new Error('secret detail');
    });
    expect(result).toEqual({ ok: false, error: 'db_error' });
  });
});
