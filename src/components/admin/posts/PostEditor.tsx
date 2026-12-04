'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { deletePost, savePost } from '@/app/admin/(protected)/recursos/actions';
import { MarkdownPreview } from '@/components/admin/MarkdownPreview';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { MediaOption } from '@/lib/admin/media-options';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { postFormSchema, postStatuses, type PostFormInput } from '@/lib/admin/posts';

const { posts, common } = adminMessages;
const errorTexts: Record<string, string> = posts.errors;

function errText(error: FieldError | undefined): string | undefined {
  if (!error) return undefined;
  return (error.message && errorTexts[error.message]) || common.validation.too_big;
}

export function PostEditor({ initial, media }: { initial: PostFormInput; media: MediaOption[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const [preview, setPreview] = useState<Record<'en' | 'es', boolean>>({ en: false, es: false });
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PostFormInput>({ resolver: zodResolver(postFormSchema), defaultValues: initial });

  async function onSubmit(values: PostFormInput) {
    setFeedback(null);
    const result = await savePost(values);
    if (result.ok) {
      setFeedback({ tone: 'success', text: posts.saved });
      if (!initial.translationKey) router.replace(`/admin/recursos/${result.data.translationKey}`);
      else router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  const onInvalid = () => setFeedback({ tone: 'warning', text: errors.en?.enabled?.message === 'atLeastOne' ? posts.atLeastOne : posts.invalid });

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="flex flex-col gap-5">
      <div className="grid gap-5 2xl:grid-cols-2">
        {(['en', 'es'] as const).map((locale) => {
          const e = errors[locale];
          const id = (f: string) => `post-${locale}-${f}`;
          const enabled = watch(`${locale}.enabled`);
          const status = watch(`${locale}.status`);
          return (
            <Card key={locale}>
              <CardHeader
                title={locale === 'en' ? common.english : common.spanish}
                actions={<Checkbox id={id('enabled')} label={posts.enabled} {...register(`${locale}.enabled`)} />}
              />
              {enabled ? (
                <CardBody className="flex flex-col gap-4">
                  <Field id={id('title')} label={posts.titleField} error={errText(e?.title)}>
                    <Input id={id('title')} maxLength={200} aria-invalid={e?.title ? true : undefined} aria-describedby={describedBy(id('title'), { error: e?.title })} {...register(`${locale}.title`)} />
                  </Field>
                  <Field id={id('slug')} label={posts.slug} hint={posts.slugHint} error={errText(e?.slug)}>
                    <Input id={id('slug')} maxLength={120} aria-invalid={e?.slug ? true : undefined} aria-describedby={describedBy(id('slug'), { hint: true, error: e?.slug })} {...register(`${locale}.slug`)} />
                  </Field>
                  <Field id={id('excerpt')} label={posts.excerpt} error={errText(e?.excerpt)}>
                    <Textarea id={id('excerpt')} rows={2} maxLength={500} {...register(`${locale}.excerpt`)} />
                  </Field>
                  <Field id={id('body')} label={posts.body} hint={posts.bodyHint} error={errText(e?.bodyMd)}>
                    <Textarea id={id('body')} rows={16} className="font-mono text-[0.8125rem]" aria-invalid={e?.bodyMd ? true : undefined} aria-describedby={describedBy(id('body'), { hint: true, error: e?.bodyMd })} {...register(`${locale}.bodyMd`)} />
                  </Field>
                  <div>
                    <Button variant="ghost" size="sm" onClick={() => setPreview((p) => ({ ...p, [locale]: !p[locale] }))}>
                      {preview[locale] ? posts.hidePreview : posts.preview}
                    </Button>
                  </div>
                  {preview[locale] ? <MarkdownPreview source={watch(`${locale}.bodyMd`)} className="rounded-[10px] border border-forest/10 bg-cream/40 p-4" /> : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id={id('status')} label={posts.status}>
                      <Select id={id('status')} {...register(`${locale}.status`)}>
                        {postStatuses.map((s) => (
                          <option key={s} value={s}>
                            {posts.statuses[s]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field id={id('date')} label={posts.publishedAt} hint={posts.publishedAtHint} error={errText(e?.publishedAt)}>
                      <Input id={id('date')} type="datetime-local" aria-invalid={e?.publishedAt ? true : undefined} aria-describedby={describedBy(id('date'), { hint: true, error: e?.publishedAt })} {...register(`${locale}.publishedAt`)} />
                    </Field>
                  </div>
                  {status === 'scheduled' ? <Alert tone="info">{posts.scheduledNote}</Alert> : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id={id('cover')} label={posts.cover}>
                      <Select id={id('cover')} {...register(`${locale}.coverPath`)}>
                        <option value="">{posts.coverNone}</option>
                        {media.map((m) => (
                          <option key={m.path} value={m.path}>
                            {m.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field id={id('coverAlt')} label={posts.coverAlt} error={errText(e?.coverAlt)}>
                      <Input id={id('coverAlt')} maxLength={300} aria-invalid={e?.coverAlt ? true : undefined} {...register(`${locale}.coverAlt`)} />
                    </Field>
                    <Field id={id('tags')} label={posts.tags}>
                      <Input id={id('tags')} {...register(`${locale}.tags`)} />
                    </Field>
                    <Field id={id('author')} label={posts.author} error={errText(e?.authorName)}>
                      <Input id={id('author')} maxLength={120} {...register(`${locale}.authorName`)} />
                    </Field>
                    <Field id={id('seoTitle')} label={posts.seoTitle} error={errText(e?.seoTitle)}>
                      <Input id={id('seoTitle')} maxLength={70} {...register(`${locale}.seoTitle`)} />
                    </Field>
                    <Field id={id('og')} label={posts.ogImage}>
                      <Select id={id('og')} {...register(`${locale}.ogImagePath`)}>
                        <option value="">{posts.ogNone}</option>
                        {media.map((m) => (
                          <option key={m.path} value={m.path}>
                            {m.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                  <Field id={id('seoDesc')} label={posts.seoDescription} error={errText(e?.seoDescription)}>
                    <Textarea id={id('seoDesc')} rows={2} maxLength={200} {...register(`${locale}.seoDescription`)} />
                  </Field>
                </CardBody>
              ) : null}
            </Card>
          );
        })}
      </div>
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
              label={posts.delete}
              title={posts.deleteTitle}
              description={posts.deleteBody}
              confirmLabel={common.delete}
              cancelLabel={common.cancel}
              onConfirm={async () => {
                const result = await deletePost({ translationKey: initial.translationKey });
                if (result.ok) router.replace('/admin/recursos');
                else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
              }}
            />
          </div>
        ) : null}
      </div>
    </form>
  );
}
