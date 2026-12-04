'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { inviteUser } from '@/app/admin/(protected)/usuarios/actions';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { adminMessages, errorMessage } from '@/lib/admin/messages';
import { inviteSchema, type InviteInput } from '@/lib/admin/users';

const { users, nav, common } = adminMessages;

export function InviteForm() {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning'; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteInput>({ resolver: zodResolver(inviteSchema), defaultValues: { email: '', fullName: '', role: 'editor' } });

  async function onSubmit(values: InviteInput) {
    setFeedback(null);
    const result = await inviteUser(values);
    if (result.ok) {
      reset();
      setFeedback({ tone: 'success', text: users.invited });
      router.refresh();
    } else setFeedback({ tone: 'warning', text: result.error === 'conflict' ? users.exists : errorMessage(result.error) });
  }

  return (
    <Card>
      <CardHeader title={users.inviteCard} description={users.inviteHint} />
      <CardBody>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 md:grid-cols-[1.3fr_1fr_180px_auto] md:items-end">
          <Field id="invite-email" label={users.email} error={errors.email ? common.validation.invalid_format : undefined}>
            <Input id="invite-email" type="email" autoComplete="off" aria-invalid={errors.email ? true : undefined} aria-describedby={describedBy('invite-email', { error: errors.email })} {...register('email')} />
          </Field>
          <Field id="invite-name" label={users.fullName}>
            <Input id="invite-name" maxLength={200} {...register('fullName')} />
          </Field>
          <Field id="invite-role" label={users.role}>
            <Select id="invite-role" {...register('role')}>
              <option value="editor">{nav.roles.editor}</option>
              <option value="admin">{nav.roles.admin}</option>
            </Select>
          </Field>
          <Button type="submit" disabled={isSubmitting}>
            {users.invite}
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
