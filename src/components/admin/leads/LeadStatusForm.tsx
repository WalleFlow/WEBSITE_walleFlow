'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { updateLead } from '@/app/admin/(protected)/leads/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { leadStatuses } from '@/lib/admin/leads';
import { adminMessages, errorMessage } from '@/lib/admin/messages';

const { leads, common } = adminMessages;

export function LeadStatusForm({
  id,
  status,
  assignedTo,
  staff,
}: {
  id: string;
  status: string;
  assignedTo: string | null;
  staff: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [assignee, setAssignee] = useState(assignedTo ?? '');
  const [message, setMessage] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMessage(null);
    const result = await updateLead({ id, status: value, assignedTo: assignee || null });
    setBusy(false);
    if (result.ok) {
      setMessage({ tone: 'success', text: common.saved });
      router.refresh();
    } else {
      setMessage({ tone: 'warning', text: errorMessage(result.error) });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Field id="lead-status" label={leads.columns.status}>
        <Select id="lead-status" value={value} onChange={(e) => setValue(e.target.value)}>
          {leadStatuses.map((s) => (
            <option key={s} value={s}>
              {leads.status[s]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="lead-assignee" label={leads.detail.assignedTo}>
        <Select id="lead-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          <option value="">{leads.detail.unassigned}</option>
          {staff.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </Select>
      </Field>
      {message ? (
        <Alert tone={message.tone} live>
          {message.text}
        </Alert>
      ) : null}
      <Button onClick={save} disabled={busy}>
        {busy ? common.saving : leads.detail.saveStatus}
      </Button>
    </div>
  );
}
