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
import { signIn, type AuthErrorCode } from '@/lib/auth/actions';
import { Turnstile } from './Turnstile';

const { auth, common } = adminMessages;

const formSchema = z.object({ email: z.email().max(320), password: z.string().min(1).max(72) });
type FormValues = z.infer<typeof formSchema>;

export function authErrorText(code: AuthErrorCode): string {
  switch (code) {
    case 'invalid_credentials':
      return auth.invalidCredentials;
    case 'captcha':
      return auth.captchaFailed;
    case 'rate_limited':
      return auth.rateLimited;
    case 'inactive':
      return auth.inactive;
    case 'forbidden':
      return auth.forbidden;
    case 'mfa_invalid':
      return auth.mfaInvalid;
    case 'weak_password':
      return auth.passwordWeak;
    case 'same_password':
      return auth.passwordSame;
    case 'link_invalid':
      return auth.linkInvalid;
    case 'unauthenticated':
      return common.errors.unauthenticated;
    case 'mfa_required':
      return common.errors.mfa_required;
    case 'not_configured':
      return common.errors.not_configured;
    case 'invalid':
      return common.errors.invalid;
    default:
      return common.errors.generic;
  }
}

export function LoginForm({ next, siteKey }: { next?: string; siteKey?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | undefined>();
  const [resetSignal, setResetSignal] = useState(0);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(formSchema) });

  async function onSubmit(values: FormValues) {
    setError(null);
    const result = await signIn({ ...values, captchaToken, next });
    if (result.ok) {
      window.location.assign(result.redirectTo);
      return;
    }
    setError(authErrorText(result.error));
    if (siteKey) setResetSignal((n) => n + 1);
  }

  const captchaMissing = Boolean(siteKey) && !captchaToken;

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
          autoComplete="username"
          autoFocus
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy('email', { error: errors.email })}
          {...register('email')}
        />
      </Field>
      <Field id="password" label={auth.password} error={errors.password ? common.validation.too_small : undefined}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={describedBy('password', { error: errors.password })}
          {...register('password')}
        />
      </Field>
      {siteKey ? <Turnstile siteKey={siteKey} action="admin-login" onToken={setCaptchaToken} resetSignal={resetSignal} /> : null}
      <Button type="submit" disabled={isSubmitting || captchaMissing} className="mt-1 w-full">
        {isSubmitting ? auth.submitting : auth.submit}
      </Button>
    </form>
  );
}
