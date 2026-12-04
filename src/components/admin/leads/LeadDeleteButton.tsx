'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteLead } from '@/app/admin/(protected)/leads/actions';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { adminMessages, errorMessage } from '@/lib/admin/messages';

const { leads, common } = adminMessages;

export function LeadDeleteButton({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <ConfirmButton
        label={leads.detail.delete}
        title={leads.detail.deleteTitle}
        description={leads.detail.deleteBody}
        confirmLabel={common.delete}
        cancelLabel={common.cancel}
        onConfirm={async () => {
          const result = await deleteLead({ id });
          if (result.ok) router.replace('/admin/leads');
          else setError(errorMessage(result.error));
        }}
      />
      {error ? <span role="alert" className="text-[0.8125rem] font-bold">{error}</span> : null}
    </>
  );
}
