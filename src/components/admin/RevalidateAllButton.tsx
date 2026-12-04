'use client';

import { useState } from 'react';
import { revalidateAll } from '@/app/admin/(protected)/sistema/actions';
import { Alert } from '@/components/ui/Alert';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { adminMessages, errorMessage } from '@/lib/admin/messages';

const { system, common } = adminMessages;

export function RevalidateAllButton() {
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <ConfirmButton
        variant="primary"
        size="md"
        label={system.revalidate}
        title={system.revalidateConfirmTitle}
        description={system.revalidateConfirmBody}
        confirmLabel={system.revalidate}
        cancelLabel={common.cancel}
        onConfirm={async () => {
          const result = await revalidateAll({});
          setFeedback(result.ok ? { tone: 'success', text: system.revalidated } : { tone: 'warning', text: errorMessage(result.error) });
        }}
      />
      {feedback ? (
        <Alert tone={feedback.tone} live>
          {feedback.text}
        </Alert>
      ) : null}
    </div>
  );
}
