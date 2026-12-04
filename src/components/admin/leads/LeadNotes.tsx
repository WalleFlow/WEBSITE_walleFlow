'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { addLeadNote } from '@/app/admin/(protected)/leads/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Textarea';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';

const { leads, common } = adminMessages;

export function LeadNotes({ leadId, notes }: { leadId: string; notes: { id: string; body: string; meta: string }[] }) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    const result = await addLeadNote({ leadId, body });
    setBusy(false);
    if (result.ok) {
      setBody('');
      router.refresh();
    } else {
      setError(errorMessage(result.error));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field id="lead-note" label={leads.detail.noteLabel} counter={fmt(common.characters, { count: body.length, max: 5000 })}>
          <Textarea id="lead-note" value={body} maxLength={5000} rows={3} placeholder={leads.detail.notePlaceholder} onChange={(e) => setBody(e.target.value)} />
        </Field>
        {error ? (
          <Alert tone="warning" live>
            {error}
          </Alert>
        ) : null}
        <Button type="submit" variant="secondary" disabled={busy || !body.trim()}>
          {leads.detail.addNote}
        </Button>
      </form>
      {notes.length === 0 ? (
        <p className="text-[0.875rem] text-muted">{leads.detail.notesEmpty}</p>
      ) : (
        <ol className="flex flex-col gap-3" aria-label={leads.detail.notes}>
          {notes.map((note) => (
            <li key={note.id} className="rounded-[12px] border border-forest/10 bg-cream/50 px-3.5 py-3">
              <p className="text-[0.875rem] whitespace-pre-wrap">{note.body}</p>
              <p className="mt-1.5 text-[0.75rem] text-muted">{note.meta}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
