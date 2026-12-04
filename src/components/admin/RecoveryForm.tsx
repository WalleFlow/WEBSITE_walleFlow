'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { adminMessages } from '@/lib/admin/messages';
import { requestPasswordRecovery } from '@/lib/auth/actions';
import { authErrorText } from './LoginForm';
import { Turnstile } from './Turnstile';

const { auth, common } = adminMessages;
const formSchema = z.object({ email: z.email().max(320) });
type FormValues = z.infer<typeof formSchema>;

export function RecoveryForm({ siteKey }: { siteKey?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | undefined>();
  const [resetSignal, setResetSignal] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

  async function onSubmit(values: FormValues) {
    setError(null);
    const result = await requestPasswordRecovery({ ...values, captchaToken });
    if (result.ok) {
      setSent(true);
      return;
    }
    setError(authErrorText(result.error));
    if (siteKey) setResetSignal((n) => n + 1);
  }

  if (sent) {
    return (
      <Alert tone="success" live>
        {auth.recoverSent}
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {error ? (
        <Alert tone="warning" live>
          {error}
        </Alert>
      ) : null}
      <Field id="email" label={auth.email} error={errors.email ? common.validation.invalid_format : undefined}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          autoFocus
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy('email', { error: errors.email })}
          {...register('email')}
        />
      </Field>
      {siteKey ? <Turnstile siteKey={siteKey} action="admin-recovery" onToken={setCaptchaToken} resetSignal={resetSignal} /> : null}
      <Button type="submit" disabled={isSubmitting || (Boolean(siteKey) && !captchaToken)} className="w-full">
        {auth.recoverSubmit}
      </Button>
    </form>
  );
}
