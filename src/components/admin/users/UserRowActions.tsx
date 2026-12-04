'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { resetUserMfa, setUserActive, updateUserRole } from '@/app/admin/(protected)/usuarios/actions';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';

const { users, nav, common } = adminMessages;

export function UserRowActions({
  kind,
  id,
  email,
  role,
  active,
  self,
}: {
  kind: 'role' | 'actions';
  id: string;
  email: string;
  role: 'admin' | 'editor';
  active: boolean;
  self: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const done = (result: { ok: boolean; error?: string }) => {
    if (result.ok) {
      setError(null);
      router.refresh();
    } else setError(errorMessage(result.error));
  };

  if (kind === 'role') {
    return (
      <div className="flex flex-col gap-1">
        <Select
          aria-label={`${users.role}: ${email}`}
          defaultValue={role}
          disabled={self}
          className="h-9 w-[150px] text-[0.875rem]"
          onChange={async (e) => done(await updateUserRole({ id, role: e.target.value }))}
        >
          <option value="editor">{nav.roles.editor}</option>
          <option value="admin">{nav.roles.admin}</option>
        </Select>
        {error ? <span role="alert" className="text-[0.75rem] font-bold">{error}</span> : null}
      </div>
    );
  }

  if (self) return <span className="text-muted">{common.none}</span>;

  return (
    <div className="flex flex-wrap gap-2">
      {active ? (
        <ConfirmButton
          label={users.deactivate}
          title={fmt(users.deactivateTitle, { email })}
          description={users.deactivateBody}
          confirmLabel={users.deactivate}
          cancelLabel={common.cancel}
          onConfirm={async () => done(await setUserActive({ id, active: false }))}
        />
      ) : (
        <Button size="sm" variant="secondary" onClick={async () => done(await setUserActive({ id, active: true }))}>
          {users.activate}
        </Button>
      )}
      <ConfirmButton
        variant="ghost"
        label={users.resetMfa}
        title={fmt(users.resetMfaTitle, { email })}
        description={users.resetMfaBody}
        confirmLabel={users.resetMfa}
        cancelLabel={common.cancel}
        onConfirm={async () => done(await resetUserMfa({ id }))}
      />
      {error ? <span role="alert" className="text-[0.75rem] font-bold">{error}</span> : null}
    </div>
  );
}
