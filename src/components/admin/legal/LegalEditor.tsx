'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { publishLegalVersion } from '@/app/admin/(protected)/legales/actions';
import { MarkdownPreview } from '@/components/admin/MarkdownPreview';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { legalPublishSchema, nextVersion, type LegalPublishInput } from '@/lib/admin/legal';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';

const { legal, common } = adminMessages;

export function LegalEditor({
  initial,
  currentVersion,
}: {
  docKey: string;
  locale: 'en' | 'es';
  initial: LegalPublishInput;
  currentVersion: string | null;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const {
    register,
    watch,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<LegalPublishInput>({ resolver: zodResolver(legalPublishSchema), defaultValues: initial, mode: 'onChange' });

  async function publish() {
    setFeedback(null);
    const valid = await trigger();
    if (!valid) {
      setFeedback({ tone: 'warning', text: legal.invalid });
      return;
    }
    const result = await publishLegalVersion(getValues());
    if (result.ok) {
      setFeedback({ tone: 'success', text: legal.published });
      router.refresh();
    } else setFeedback({ tone: 'warning', text: result.error === 'conflict' ? legal.versionExists : errorMessage(result.error) });
  }

  const version = watch('version');

  return (
    <Card>
      <CardBody className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="legal-version"
            label={legal.version}
            hint={currentVersion ? fmt(legal.versionHint, { current: currentVersion, next: nextVersion(currentVersion) || '—' }) : undefined}
            error={errors.version ? common.validation.invalid_format : undefined}
          >
            <Input id="legal-version" maxLength={20} aria-invalid={errors.version ? true : undefined} aria-describedby={describedBy('legal-version', { hint: currentVersion, error: errors.version })} {...register('version')} />
          </Field>
          <Field id="legal-date" label={legal.effectiveDate} error={errors.effectiveDate ? common.validation.invalid_format : undefined}>
            <Input id="legal-date" type="date" aria-invalid={errors.effectiveDate ? true : undefined} {...register('effectiveDate')} />
          </Field>
        </div>
        <Field id="legal-body" label={legal.body} hint={legal.bodyHint} error={errors.bodyMd ? common.validation.too_small : undefined}>
          <Textarea id="legal-body" rows={22} className="font-mono text-[0.8125rem]" aria-invalid={errors.bodyMd ? true : undefined} aria-describedby={describedBy('legal-body', { hint: true, error: errors.bodyMd })} {...register('bodyMd')} />
        </Field>
        <div>
          <Button variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
            {preview ? legal.hidePreview : legal.preview}
          </Button>
        </div>
        {preview ? <MarkdownPreview source={watch('bodyMd')} className="rounded-[10px] border border-forest/10 bg-cream/40 p-4" /> : null}
        {feedback ? (
          <Alert tone={feedback.tone} live>
            {feedback.text}
          </Alert>
        ) : null}
        <div>
          <ConfirmButton
            variant="primary"
            size="md"
            label={legal.publish}
            title={fmt(legal.publishTitle, { version })}
            description={legal.publishBody}
            confirmLabel={legal.publish}
            cancelLabel={common.cancel}
            onConfirm={publish}
          />
        </div>
      </CardBody>
    </Card>
  );
}
