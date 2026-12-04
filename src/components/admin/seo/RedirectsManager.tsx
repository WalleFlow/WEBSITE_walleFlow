'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createRedirect, deleteRedirect, toggleRedirect } from '@/app/admin/(protected)/seo/actions';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { ConfirmButton } from '@/components/ui/ConfirmButton';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { redirectFormSchema, type RedirectFormInput } from '@/lib/admin/seo';

const { seo, common } = adminMessages;

interface RedirectItem {
  id: string;
  source: string;
  destination: string;
  permanent: boolean;
  isActive: boolean;
}

export function RedirectsManager({ items }: { items: RedirectItem[] }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RedirectFormInput>({ resolver: zodResolver(redirectFormSchema), defaultValues: { source: '', destination: '', permanent: true } });

  async function onSubmit(values: RedirectFormInput) {
    setFeedback(null);
    const result = await createRedirect(values);
    if (result.ok) {
      reset();
      setFeedback({ tone: 'success', text: common.saved });
      router.refresh();
    } else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  async function act(promise: Promise<{ ok: boolean; error?: string }>) {
    const result = await promise;
    if (result.ok) router.refresh();
    else setFeedback({ tone: 'warning', text: errorMessage(result.error) });
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader title={seo.add} />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 md:grid-cols-[1fr_1fr_200px_auto] md:items-end">
            <Field id="r-source" label={seo.source} error={errors.source ? seo.sourceInvalid : undefined}>
              <Input id="r-source" placeholder="/old-page" aria-invalid={errors.source ? true : undefined} aria-describedby={describedBy('r-source', { error: errors.source })} {...register('source')} />
            </Field>
            <Field id="r-dest" label={seo.destination} error={errors.destination ? seo.destinationInvalid : undefined}>
              <Input id="r-dest" placeholder="/new-page" aria-invalid={errors.destination ? true : undefined} aria-describedby={describedBy('r-dest', { error: errors.destination })} {...register('destination')} />
            </Field>
            <Field id="r-type" label={seo.type}>
              <Select id="r-type" defaultValue="301" onChange={(e) => setValue('permanent', e.target.value === '301')}>
                <option value="301">{seo.permanent}</option>
                <option value="302">{seo.temporary}</option>
              </Select>
            </Field>
            <Button type="submit" disabled={isSubmitting}>
              {seo.add}
            </Button>
          </form>
          {feedback ? (
            <Alert tone={feedback.tone} live className="mt-4">
              {feedback.text}
            </Alert>
          ) : null}
        </CardBody>
      </Card>
      <Card>
        {items.length === 0 ? (
          <p className="px-5 py-10 text-center text-muted">{seo.redirectsEmpty}</p>
        ) : (
          <Table>
            <THead>
              <tr>
                <Th>{seo.source}</Th>
                <Th>{seo.destination}</Th>
                <Th>{seo.type}</Th>
                <Th>{seo.active}</Th>
                <Th className="text-right">
                  <span className="sr-only">{common.delete}</span>
                </Th>
              </tr>
            </THead>
            <TBody>
              {items.map((item) => (
                <Tr key={item.id}>
                  <Td>
                    <code>{item.source}</code>
                  </Td>
                  <Td className="break-all">
                    <code>{item.destination}</code>
                  </Td>
                  <Td>
                    <Badge tone="muted">{item.permanent ? '301' : '302'}</Badge>
                  </Td>
                  <Td>
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        className="size-4 accent-forest"
                        checked={item.isActive}
                        aria-label={`${seo.active}: ${item.source}`}
                        onChange={(e) => act(toggleRedirect({ id: item.id, isActive: e.target.checked }))}
                      />
                      {item.isActive ? common.active : common.inactive}
                    </label>
                  </Td>
                  <Td className="text-right">
                    <ConfirmButton
                      label={seo.deleteRedirect}
                      title={seo.deleteRedirectTitle}
                      description={seo.deleteRedirectBody}
                      confirmLabel={common.delete}
                      cancelLabel={common.cancel}
                      onConfirm={() => act(deleteRedirect({ id: item.id }))}
                    />
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
