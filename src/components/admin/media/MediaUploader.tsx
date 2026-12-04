'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { createUploadSlot, finalizeUpload } from '@/app/admin/(protected)/medios/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { allowedImageMimes, MAX_UPLOAD_BYTES } from '@/lib/admin/image';
import { adminMessages, errorMessage } from '@/lib/admin/messages';

const { media } = adminMessages;
const rejected: Record<string, string> = media.rejected;

export function MediaUploader() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [altEn, setAltEn] = useState('');
  const [altEs, setAltEs] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    const file = fileInput.current?.files?.[0];
    const fail = (text: string) => setFeedback({ tone: 'warning', text });
    if (!file) return fail(rejected.not_image!);
    if (!altEn.trim() || !altEs.trim()) return fail(rejected.alt!);
    if (!(allowedImageMimes as readonly string[]).includes(file.type)) return fail(rejected.type!);
    if (file.size > MAX_UPLOAD_BYTES) return fail(rejected.too_large!);

    setBusy(true);
    try {
      const slot = await createUploadSlot({ mime: file.type, size: file.size });
      if (!slot.ok) return fail(errorMessage(slot.error));
      // Plain PUT to the one-time signed URL (same request shape as storage-js), so no
      // Supabase client code ships in the admin bundle.
      const body = new FormData();
      body.append('cacheControl', '3600');
      body.append('', file);
      const upload = await fetch(slot.data.signedUrl, {
        method: 'PUT',
        body,
        headers: { 'x-upsert': 'false', apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '' },
      }).catch(() => null);
      if (!upload?.ok) return fail(rejected.upload!);
      const result = await finalizeUpload({ path: slot.data.path, altEn, altEs });
      if (!result.ok) return fail(errorMessage(result.error));
      if (!result.data.ok) return fail(rejected[result.data.reason] ?? rejected.upload!);
      setFeedback({ tone: 'success', text: media.uploaded });
      setAltEn('');
      setAltEs('');
      if (fileInput.current) fileInput.current.value = '';
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title={media.uploadCard} />
      <CardBody>
        <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.2fr_1fr_1fr_auto] lg:items-end">
          <Field id="media-file" label={media.file} hint={media.fileHint}>
            <input
              ref={fileInput}
              id="media-file"
              type="file"
              accept={allowedImageMimes.join(',')}
              aria-describedby="media-file-hint"
              className="block w-full text-[0.875rem] file:mr-3 file:h-9 file:cursor-pointer file:rounded-[9px] file:border file:border-forest/20 file:bg-white file:px-3 file:font-bold file:text-ink hover:file:bg-mist"
            />
          </Field>
          <Field id="media-alt-en" label={media.altEn}>
            <Input id="media-alt-en" value={altEn} maxLength={300} onChange={(e) => setAltEn(e.target.value)} />
          </Field>
          <Field id="media-alt-es" label={media.altEs}>
            <Input id="media-alt-es" value={altEs} maxLength={300} onChange={(e) => setAltEs(e.target.value)} />
          </Field>
          <Button type="submit" disabled={busy}>
            {busy ? media.uploading : media.upload}
          </Button>
        </form>
        {feedback ? (
          <Alert tone={feedback.tone} live className="mt-4">
            {feedback.text}
          </Alert>
        ) : null}
      </CardBody>
    </Card>
  );
}
