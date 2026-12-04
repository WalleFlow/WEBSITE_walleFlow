import type { Metadata } from 'next';
import { InviteForm } from '@/components/admin/users/InviteForm';
import { UserRowActions } from '@/components/admin/users/UserRowActions';
import { PageHeader } from '@/components/admin/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { adminMessages, formatDateTime } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';
import { createAdminClient } from '@/lib/supabase/admin';

const { users, common } = adminMessages;

export const metadata: Metadata = { title: users.title };

export default async function UsersPage() {
  const staff = await requireStaffPage({ role: 'admin' });
  const { data: profiles } = await staff.supabase.from('profiles').select('id, email, full_name, role, is_active').order('email');

  // Auth details (MFA factors, last sign-in, invitation state) need the secret key; read-only.
  const admin = createAdminClient();
  const authUsers = new Map<string, { mfa: boolean; lastSignIn: string | null; invited: boolean }>();
  if (admin) {
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    for (const user of data?.users ?? []) {
      authUsers.set(user.id, {
        mfa: (user.factors ?? []).some((f) => f.status === 'verified'),
        lastSignIn: user.last_sign_in_at ?? null,
        invited: Boolean(user.invited_at) && !user.last_sign_in_at,
      });
    }
  }

  return (
    <>
      <PageHeader title={users.title} description={users.description} />
      <div className="flex flex-col gap-5">
        {!admin ? <Alert tone="warning">{users.secretMissing}</Alert> : null}
        <InviteForm />
        <Card>
          <Table>
            <THead>
              <tr>
                <Th>{users.columns.person}</Th>
                <Th>{users.columns.role}</Th>
                <Th>{users.columns.mfa}</Th>
                <Th>{users.columns.status}</Th>
                <Th>{users.columns.lastSignIn}</Th>
                <Th>{users.columns.actions}</Th>
              </tr>
            </THead>
            <TBody>
              {(profiles ?? []).map((p) => {
                const auth = authUsers.get(p.id);
                const self = p.id === staff.userId;
                return (
                  <Tr key={p.id}>
                    <Td>
                      <span className="font-bold">{p.full_name || p.email}</span>
                      {self ? <Badge tone="muted" className="ml-2">{users.you}</Badge> : null}
                      {p.full_name ? <span className="block text-[0.8125rem] text-muted">{p.email}</span> : null}
                    </Td>
                    <Td>
                      <UserRowActions kind="role" id={p.id} email={p.email} role={p.role === 'admin' ? 'admin' : 'editor'} active={p.is_active} self={self} />
                    </Td>
                    <Td>
                      {auth ? <Badge tone={auth.mfa ? 'teal' : 'gold'}>{auth.mfa ? users.mfaOn : users.mfaOff}</Badge> : common.none}
                    </Td>
                    <Td>
                      {!p.is_active ? (
                        <Badge tone="muted">{common.inactive}</Badge>
                      ) : auth?.invited ? (
                        <Badge tone="gold">{users.pendingInvite}</Badge>
                      ) : (
                        <Badge tone="teal">{common.active}</Badge>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-muted">{auth?.lastSignIn ? formatDateTime(auth.lastSignIn) : users.neverSignedIn}</Td>
                    <Td>
                      <UserRowActions kind="actions" id={p.id} email={p.email} role={p.role === 'admin' ? 'admin' : 'editor'} active={p.is_active} self={self} />
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
        </Card>
      </div>
    </>
  );
}
