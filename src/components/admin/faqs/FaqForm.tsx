'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { deleteFaq, saveFaq } from '@/app/admin/(protected)/faqs/actions';
import { MarkdownPreview } from '@/components/admin/MarkdownPreview';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { faqPages } from '@/content/schema/faq';
import { faqFormSchema, type FaqFormInput } from '@/lib/admin/faqs';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';

const { faqs, common, fields } = adminMessages;
const routeLabels: Record<string, string> = fields.routes;

export function FaqForm({ initial }: { initial: FaqFormInput }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FaqFormInput>({ resolver: zodResolver(faqFormSchema), defaultValues: initial });

  async function onSubmit(values: FaqFormInput) {
    setFeedback(null);
    const result = await saveFaq(values);
    if (result.ok) {
      setFeedback({ tone: 'success', text: faqs.saved });
      if (!initial.translationKey) router.replace(`/admin/faqs/${result.data.translationKey}`);
      else router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  const locales = [
    { key: 'en' as const, label: common.english },
    { key: 'es' as const, label: common.spanish },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <Card>
        <CardBody className="grid gap-6 lg:grid-cols-2">
          {locales.map(({ key, label }) => {
            const qErr = errors[key]?.question;
            const aErr = errors[key]?.answer;
            const answer = watch(`${key}.answer`);
            return (
              <div key={key} className="flex min-w-0 flex-col gap-4">
                <p className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{label}</p>
                <Field id={`${key}-q`} label={faqs.question} error={qErr ? common.validation.too_small : undefined} counter={fmt(common.characters, { count: watch(`${key}.question`).length, max: 300 })}>
                  <Input id={`${key}-q`} maxLength={300} aria-invalid={qErr ? true : undefined} aria-describedby={describedBy(`${key}-q`, { error: qErr })} {...register(`${key}.question`)} />
                </Field>
                <Field id={`${key}-a`} label={faqs.answer} hint={faqs.answerHint} error={aErr ? common.validation.too_small : undefined}>
                  <Textarea id={`${key}-a`} rows={7} maxLength={5000} aria-invalid={aErr ? true : undefined} aria-describedby={describedBy(`${key}-a`, { hint: true, error: aErr })} {...register(`${key}.answer`)} />
                </Field>
                {preview ? <MarkdownPreview source={answer} className="rounded-[10px] border border-forest/10 bg-cream/40 p-3" /> : null}
              </div>
            );
          })}
          <div className="lg:col-span-2">
            <Button variant="ghost" size="sm" onClick={() => setPreview((p) => !p)}>
              {preview ? faqs.hidePreview : faqs.preview}
            </Button>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardBody className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <Checkbox id="faq-published" label={faqs.isPublished} hint={faqs.isPublishedHint} {...register('isPublished')} />
            <Checkbox id="faq-home" label={faqs.showOnHome} {...register('showOnHome')} />
          </div>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[0.8125rem] font-bold">{faqs.pages}</legend>
            {faqPages.map((page) => (
              <Checkbox key={page} id={`faq-page-${page}`} value={page} label={routeLabels[page] ?? page} {...register('pages')} />
            ))}
          </fieldset>
        </CardBody>
      </Card>
      {feedback ? (
        <Alert tone={feedback.tone} live>
          {feedback.text}
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? common.saving : common.save}
        </Button>
        {initial.translationKey ? (
          <div className="ml-auto">
            <ConfirmButton
              label={faqs.delete}
              title={faqs.deleteTitle}
              description={faqs.deleteBody}
              confirmLabel={common.delete}
              cancelLabel={common.cancel}
              onConfirm={async () => {
                const result = await deleteFaq({ translationKey: initial.translationKey });
                if (result.ok) router.replace('/admin/faqs');
                else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
              }}
            />
          </div>
        ) : null}
      </div>
    </form>
  );
}
