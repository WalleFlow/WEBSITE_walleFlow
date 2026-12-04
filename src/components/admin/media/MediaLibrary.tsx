'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteMedia, updateMediaAlt } from '@/app/admin/(protected)/medios/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { Input } from '@/components/ui/Input';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';

const { media, common } = adminMessages;

interface MediaItem {
  id: string;
  path: string;
  url: string;
  altEn: string;
  altEs: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
}

function MediaCard({ item }: { item: MediaItem }) {
  const router = useRouter();
  const [altEn, setAltEn] = useState(item.altEn);
  const [altEs, setAltEs] = useState(item.altEs);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const dirty = altEn !== item.altEn || altEs !== item.altEs;

  return (
    <Card className="flex flex-col overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from Supabase Storage */}
      <img src={item.url} alt={item.altEs || item.altEn} loading="lazy" className="aspect-[4/3] w-full border-b border-forest/10 bg-mist object-contain" />
      <div className="flex flex-1 flex-col gap-2.5 p-3.5">
        <p className="text-[0.75rem] text-muted">
          {item.width && item.height ? `${fmt(media.dimensions, { width: item.width, height: item.height })} · ` : ''}
          {(item.sizeBytes / 1024).toFixed(0)} KB · <code className="break-all">{item.path}</code>
        </p>
        <label className="text-[0.75rem] font-bold" htmlFor={`alt-en-${item.id}`}>
          {media.altEn}
        </label>
        <Input id={`alt-en-${item.id}`} value={altEn} maxLength={300} onChange={(e) => setAltEn(e.target.value)} className="h-9 text-[0.875rem]" />
        <label className="text-[0.75rem] font-bold" htmlFor={`alt-es-${item.id}`}>
          {media.altEs}
        </label>
        <Input id={`alt-es-${item.id}`} value={altEs} maxLength={300} onChange={(e) => setAltEs(e.target.value)} className="h-9 text-[0.875rem]" />
        {feedback ? (
          <Alert tone={feedback.tone} live>
            {feedback.text}
          </Alert>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Button
            size="sm"
            variant="secondary"
            disabled={!dirty || !altEn.trim() || !altEs.trim()}
            onClick={async () => {
              const result = await updateMediaAlt({ id: item.id, altEn, altEs });
              setFeedback(result.ok ? { tone: 'success', text: common.saved } : { tone: 'warning', text: errorMessage(result.error) });
              if (result.ok) router.refresh();
            }}
          >
            {media.editAlt}
          </Button>
          <ConfirmButton
            label={media.delete}
            title={media.deleteTitle}
            description={media.deleteBody}
            confirmLabel={common.delete}
            cancelLabel={common.cancel}
            onConfirm={async () => {
              const result = await deleteMedia({ id: item.id });
              if (result.ok) router.refresh();
              else setFeedback({ tone: 'warning', text: result.error === 'in_use' ? media.inUse : errorMessage(result.error) });
            }}
          />
        </div>
      </div>
    </Card>
  );
}

export function MediaLibrary({ items }: { items: MediaItem[] }) {
  if (items.length === 0) {
    return (
      <Card>
        <p className="px-5 py-10 text-center text-muted">{media.empty}</p>
      </Card>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <MediaCard key={item.id} item={item} />
      ))}
    </div>
  );
}
