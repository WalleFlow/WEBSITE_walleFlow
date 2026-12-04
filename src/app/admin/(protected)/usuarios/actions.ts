'use server';

import { headers } from 'next/headers';
import { ActionError, assertDb, runStaffAction } from '@/lib/admin/action';
import { logAudit } from '@/lib/admin/audit';
import { inviteSchema, userActiveSchema, userIdSchema, userRoleSchema } from '@/lib/admin/users';
import { createAdminClient } from '@/lib/supabase/admin';

/** Long ban used to lock deactivated accounts out of Supabase Auth (token refresh fails). */
const BAN_FOREVER = '876000h';

async function origin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV === 'production' && configured) return configured.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('host') ?? 'localhost:3000';
  return `${h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')}://${host}`;
}

function requireAdminClient() {
  const admin = createAdminClient();
  if (!admin) throw new ActionError('not_configured');
  return admin;
}

/** Invites a person by email and creates their profile with the chosen role. Admin only. */
export async function inviteUser(input: unknown) {
  return runStaffAction({ role: 'admin' }, inviteSchema, input, async ({ supabase, userId }, data) => {
    const admin = requireAdminClient();
    const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: `${await origin()}/admin/auth/callback`,
    });
    if (error || !invited.user) {
      if (error?.code === 'email_exists' || error?.status === 422) throw new ActionError('conflict');
      console.error('[admin] invite failed', { code: error?.code });
      throw new ActionError('db_error');
    }
    const { error: profileError } = await supabase.from('profiles').upsert(
      { id: invited.user.id, email: data.email, full_name: data.fullName || null, role: data.role, is_active: true },
      { onConflict: 'id' },
    );
    assertDb(profileError, 'inviteUser.profile');
    await logAudit(userId, 'invite', 'auth.users', invited.user.id, { role: data.role });
  });
}

export async function updateUserRole(input: unknown) {
  return runStaffAction({ role: 'admin' }, userRoleSchema, input, async ({ supabase, userId }, data) => {
    if (data.id === userId) throw new ActionError('self');
    const { error } = await supabase.from('profiles').update({ role: data.role }).eq('id', data.id);
    assertDb(error, 'updateUserRole');
  });
}

/** Deactivates (profile off + Auth ban) or reactivates an account. Never your own. */
export async function setUserActive(input: unknown) {
  return runStaffAction({ role: 'admin' }, userActiveSchema, input, async ({ supabase, userId }, data) => {
    if (data.id === userId) throw new ActionError('self');
    const { error } = await supabase.from('profiles').update({ is_active: data.active }).eq('id', data.id);
    assertDb(error, 'setUserActive.profile');
    const admin = requireAdminClient();
    const { error: banError } = await admin.auth.admin.updateUserById(data.id, { ban_duration: data.active ? 'none' : BAN_FOREVER });
    if (banError) {
      console.error('[admin] ban update failed', { code: banError.code });
      throw new ActionError('db_error');
    }
    await logAudit(userId, data.active ? 'unban' : 'ban', 'auth.users', data.id);
  });
}

/** Removes every MFA factor of a user (lost authenticator). They must enrol again. */
export async function resetUserMfa(input: unknown) {
  return runStaffAction({ role: 'admin' }, userIdSchema, input, async ({ userId }, data) => {
    if (data.id === userId) throw new ActionError('self');
    const admin = requireAdminClient();
    const { data: factors, error } = await admin.auth.admin.mfa.listFactors({ userId: data.id });
    if (error) throw new ActionError('db_error');
    for (const factor of factors.factors) {
      const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId: data.id });
      if (deleteError) throw new ActionError('db_error');
    }
    await logAudit(userId, 'mfa_reset', 'auth.users', data.id);
  });
}
