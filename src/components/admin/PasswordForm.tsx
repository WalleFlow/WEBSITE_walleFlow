'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { describedBy, Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { adminMessages, fmt } from '@/lib/admin/messages';
import { setPassword } from '@/lib/auth/actions';
import { newPasswordSchema, PASSWORD_MIN, type NewPasswordInput } from '@/lib/auth/password';
import { authErrorText } from './LoginForm';

const { auth, common } = adminMessages;

export function PasswordForm() {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput>({ resolver: zodResolver(newPasswordSchema) });

  async function onSubmit(values: NewPasswordInput) {
    setError(null);
    const result = await setPassword(values);
    if (result.ok) {
      window.location.assign(result.redirectTo);
      return;
    }
    if (result.error === 'mfa_required') {
      window.location.assign('/admin/mfa?next=/admin/password');
      return;
    }
    setError(authErrorText(result.error));
  }

  const tooShort = fmt(auth.passwordTooShort, { min: PASSWORD_MIN });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      {error ? (
        <Alert tone="warning" live>
          {error}
        </Alert>
      ) : null}
      <Field id="password" label={auth.newPassword} error={errors.password ? tooShort : undefined}>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy('password', { error: errors.password })}
          {...register('password')}
        />
      </Field>
      <Field id="confirm" label={auth.confirmPassword} error={errors.confirm ? common.validation.mismatch : undefined}>
        <Input
          id="confirm"
          type="password"
          autoComplete="new-password"
          aria-invalid={errors.confirm ? true : undefined}
          aria-describedby={describedBy('confirm', { error: errors.confirm })}
          {...register('confirm')}
        />
      </Field>
      <Button type="submit" disabled={isSubmitting} className="w-full">
        {auth.passwordSubmit}
      </Button>
    </form>
  );
}
