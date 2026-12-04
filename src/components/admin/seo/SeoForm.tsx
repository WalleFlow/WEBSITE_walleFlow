'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { saveSeo } from '@/app/admin/(protected)/seo/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { MediaOption } from '@/lib/admin/media-options';
import { adminMessages, errorMessage, fmt } from '@/lib/admin/messages';
import { seoFormSchema, type SeoFormInput } from '@/lib/admin/seo';

const { seo, common } = adminMessages;

export function SeoForm({ initial, media }: { initial: SeoFormInput; media: MediaOption[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SeoFormInput>({ resolver: zodResolver(seoFormSchema), defaultValues: initial });

  async function onSubmit(values: SeoFormInput) {
    setFeedback(null);
    const result = await saveSeo(values);
    if (result.ok) {
      setFeedback({ tone: 'success', text: seo.saved });
      router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <Card>
        <CardBody className="grid gap-6 lg:grid-cols-2">
          {(['en', 'es'] as const).map((locale) => {
            const e = errors[locale];
            const id = (f: string) => `seo-${locale}-${f}`;
            const og = watch(`${locale}.ogImagePath`);
            const ogUrl = media.find((m) => m.path === og)?.url;
            return (
              <div key={locale} className="flex min-w-0 flex-col gap-4">
                <p className="text-[0.75rem] font-bold tracking-[0.06em] text-forest">{locale === 'en' ? common.english : common.spanish}</p>
                <Field id={id('title')} label={seo.fieldTitle} error={e?.title ? common.validation.too_big : undefined} counter={fmt(common.characters, { count: watch(`${locale}.title`).length, max: 60 })}>
                  <Input id={id('title')} maxLength={60} aria-invalid={e?.title ? true : undefined} aria-describedby={describedBy(id('title'), { error: e?.title })} {...register(`${locale}.title`)} />
                </Field>
                <Field id={id('desc')} label={seo.fieldDescription} error={e?.description ? common.validation.too_big : undefined} counter={fmt(common.characters, { count: watch(`${locale}.description`).length, max: 155 })}>
                  <Textarea id={id('desc')} maxLength={155} rows={3} aria-invalid={e?.description ? true : undefined} aria-describedby={describedBy(id('desc'), { error: e?.description })} {...register(`${locale}.description`)} />
                </Field>
                <Field id={id('canonical')} label={seo.fieldCanonical} hint={seo.fieldCanonicalHint} error={e?.canonical ? common.validation.invalid_format : undefined}>
                  <Input id={id('canonical')} type="url" placeholder="https://" aria-invalid={e?.canonical ? true : undefined} aria-describedby={describedBy(id('canonical'), { hint: true, error: e?.canonical })} {...register(`${locale}.canonical`)} />
                </Field>
                <Field id={id('og')} label={seo.fieldOg}>
                  <Select id={id('og')} {...register(`${locale}.ogImagePath`)}>
                    <option value="">{seo.fieldOgNone}</option>
                    {media.map((m) => (
                      <option key={m.path} value={m.path}>
                        {m.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                {ogUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail from Supabase Storage
                  <img src={ogUrl} alt="" className="aspect-[1200/630] w-full max-w-[320px] rounded-[10px] border border-forest/10 object-cover" />
                ) : null}
                <Checkbox id={id('noindex')} label={seo.fieldNoindex} {...register(`${locale}.noindex`)} />
              </div>
            );
          })}
        </CardBody>
      </Card>
      {feedback ? (
        <Alert tone={feedback.tone} live>
          {feedback.text}
        </Alert>
      ) : null}
      <div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? common.saving : common.save}
        </Button>
      </div>
    </form>
  );
}
