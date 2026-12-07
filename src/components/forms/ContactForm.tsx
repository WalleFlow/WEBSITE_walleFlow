'use client';

// First import on purpose: zod must be jitless before any schema below compiles (D-134), and this
// form is the only public island that parses with zod.
import '@/components/security/ZodJitless';
import { zodResolver } from '@hookform/resolvers/zod';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { beginLead, submitLead } from '@/app/actions/lead';
import { Button } from '@/components/site/Button';
import { cn } from '@/lib/cn';
import { rememberLeadIdentifiers } from '@/lib/tracking/enhanced';
import {
  emptyLeadFields,
  leadFieldsSchema,
  leadLimits,
  urlAttributionKeys,
  type LeadErrorKey,
  type LeadFieldName,
  type LeadFields,
  type LeadFieldsInput,
  type SubmitLeadResult,
} from '@/lib/validation/lead';
import { CheckboxField } from './CheckboxField';
import { dispatchLeadEvent } from './leadEvent';
import { PhoneField } from './PhoneField';
import { SelectField } from './SelectField';
import type { ContactFormStrings } from './strings';
import { SuccessEntry } from './SuccessEntry';
import { TextField } from './TextField';
import { TurnstileWidget, type TurnstileHandle } from './TurnstileWidget';

export type ContactFormVariant = 'full' | 'short';
export type ContactFormSuccess = { mode: 'inline' } | { mode: 'redirect'; href: string };

export interface ContactFormProps {
  strings: ContactFormStrings;
  locale: 'en' | 'es';
  /** `short` (campaign landings): name, email, company, business type, volume and consents. */
  variant?: ContactFormVariant;
  /** `inline` shows the settled entry; `redirect` navigates (e.g. to the localized thank-you). */
  onSuccess?: ContactFormSuccess;
  /** Campaign landing slug stored with the lead. */
  landingSlug?: string;
  /** NEXT_PUBLIC_TURNSTILE_SITE_KEY; Turnstile is skipped when absent (D-017). */
  turnstileSiteKey?: string | null;
}

/** The client waits at least this long after `beginLead()` so a fast human is never dropped. */
const MIN_FILL_MS = 2_500;

/** Field order, used to focus the first invalid field. */
const fieldOrder: LeadFieldName[] = [
  'name',
  'email',
  'company',
  'phoneCountry',
  'phone',
  'businessType',
  'businessTypeOther',
  'monthlyVolume',
  'message',
  'consentPrivacy',
  'consentMarketing',
];

type FormError = Extract<SubmitLeadResult, { status: 'error' }>['error'];

const GENERIC_RESULT: SubmitLeadResult = { status: 'error', error: 'generic' };

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function newEventId(): string {
  return crypto.randomUUID();
}

function urlAttribution(): Partial<Record<(typeof urlAttributionKeys)[number], string>> | undefined {
  const params = new URLSearchParams(window.location.search);
  const result: Partial<Record<(typeof urlAttributionKeys)[number], string>> = {};
  for (const key of urlAttributionKeys) {
    const value = params.get(key)?.trim();
    if (value) result[key] = value.slice(0, 500);
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function externalReferrer(): string | undefined {
  if (!document.referrer) return undefined;
  try {
    const url = new URL(document.referrer);
    return url.origin === window.location.origin ? undefined : document.referrer.slice(0, 2000);
  } catch {
    return undefined;
  }
}

/** Splits a template around `{email}` and renders the address as a mailto link. */
function withEmailLink(template: string, email: string): ReactNode {
  const [before, after] = template.split('{email}');
  if (after === undefined) return template;
  return (
    <>
      {before}
      <a
        href={`mailto:${email}`}
        data-contact-channel="email"
        className="font-bold text-forest underline underline-offset-[0.2em]"
      >
        {email}
      </a>
      {after}
    </>
  );
}

/**
 * Lead form island (docs/02 · ContactForm). Large fields with visible labels, inline errors
 * (icon + text), focus on the first invalid field, aria-live status, optimistic pending state
 * and the "entry settled" success. Strings arrive as props (D-030).
 */
export function ContactForm({
  strings,
  locale,
  variant = 'full',
  onSuccess = { mode: 'inline' },
  landingSlug,
  turnstileSiteKey,
}: ContactFormProps) {
  const id = useId();
  const router = useRouter();
  const fieldId = (name: string) => `${id}-${name}`;

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    setFocus,
    control,
    formState: { errors },
  } = useForm<LeadFieldsInput, unknown, LeadFields>({
    resolver: zodResolver(leadFieldsSchema),
    defaultValues: emptyLeadFields,
    shouldFocusError: true,
  });
  const phoneCountry = useWatch({ control, name: 'phoneCountry' });
  const businessType = useWatch({ control, name: 'businessType' });

  const [phase, setPhase] = useState<'idle' | 'pending' | 'success'>('idle');
  const [formError, setFormError] = useState<FormError | null>(null);
  const [submitted, setSubmitted] = useState<{ firstName: string; email: string } | null>(null);
  const [engaged, setEngaged] = useState(false);
  const [ready, setReady] = useState(false);

  const token = useRef<Promise<{ value: string | null; at: number }> | null>(null);
  const eventId = useRef<string | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const busy = useRef(false);

  /** First focus: ask the server for the signed start time (minimum fill time). */
  function ensureToken() {
    if (!engaged) setEngaged(true);
    token.current ??= beginLead()
      .then((result) => {
        setReady(result.token !== null);
        return { value: result.token, at: Date.now() };
      })
      .catch(() => ({ value: null, at: Date.now() }));
    return token.current;
  }

  const errorText = (key: string | undefined, field: LeadFieldName): string | undefined => {
    if (!errors[field]) return undefined;
    const known = key && key in strings.errors ? (key as LeadErrorKey) : null;
    return strings.errors[known ?? (field as LeadErrorKey)] ?? strings.errors.generic;
  };

  function fail(error: FormError) {
    setFormError(error);
    setPhase('idle');
    turnstile.current?.reset();
    // A rejected token must not be reused: the next attempt asks for a fresh one.
    if (error === 'verification') {
      token.current = null;
      setReady(false);
    }
  }

  async function onValid(values: LeadFields) {
    if (busy.current) return;
    busy.current = true;
    setPhase('pending');
    setFormError(null);

    try {
      const started = await ensureToken();
      if (!started.value) return fail('verification');
      const elapsed = Date.now() - started.at;
      if (elapsed < MIN_FILL_MS) await wait(MIN_FILL_MS - elapsed);

      let turnstileToken: string | undefined;
      if (turnstileSiteKey) {
        turnstileToken = (await turnstile.current?.getToken()) ?? undefined;
        if (!turnstileToken) return fail('verification');
      }

      eventId.current ??= newEventId();
      let result: SubmitLeadResult;
      try {
        result = await submitLead({
          fields: getValues(),
          token: started.value,
          website: honeypot.current?.value ?? '',
          turnstileToken,
          eventId: eventId.current,
          locale,
          sourcePath: window.location.pathname.slice(0, 2000),
          landingSlug,
          referrer: externalReferrer(),
          attribution: urlAttribution(),
        });
      } catch {
        result = GENERIC_RESULT;
      }

      if (result.status === 'success') {
        // In memory only, for Google enhanced conversions hashed locally (SA-010). `values` is the
        // parsed output, so the phone is already E.164 (country code applied), never the raw input.
        rememberLeadIdentifiers(eventId.current, { email: values.email, phone: values.phone });
        dispatchLeadEvent({
          eventId: eventId.current,
          businessType: values.businessType,
          monthlyVolume: values.monthlyVolume,
          locale,
          variant,
          landingSlug: landingSlug ?? null,
          sourcePath: window.location.pathname,
        });
        eventId.current = null;
        if (onSuccess.mode === 'redirect') {
          router.push(onSuccess.href);
          return;
        }
        setSubmitted({ firstName: values.name.split(/\s+/)[0] ?? values.name, email: values.email });
        setPhase('success');
        return;
      }

      if (result.status === 'invalid') {
        setPhase('idle');
        const names = fieldOrder.filter((name) => result.fields[name]);
        for (const name of names) {
          setError(name, { type: 'server', message: result.fields[name] });
        }
        const first = names[0];
        if (first) setFocus(first);
        else fail('generic');
        return;
      }

      fail(result.error);
    } finally {
      busy.current = false;
    }
  }

  const pending = phase === 'pending';
  const short = variant === 'short';
  // One message for the phone group: the number's, or the country's (tampered value only).
  const phoneError =
    errorText(errors.phone?.message, 'phone') ?? errorText(errors.phoneCountry?.message, 'phoneCountry');

  const liveMessage =
    phase === 'success' && submitted
      ? strings.success.replace('{firstName}', submitted.firstName).replace('{email}', submitted.email)
      : pending
        ? strings.pending
        : formError
          ? strings.errors[formError].replace('{email}', strings.contactEmail)
          : '';

  const status = (
    <p role="status" aria-live="polite" data-testid="lead-status" className="sr-only">
      {liveMessage}
    </p>
  );

  if (phase === 'success' && submitted) {
    return (
      <div>
        {status}
        <SuccessEntry
          title={strings.successTitle}
          message={strings.success
            .replace('{firstName}', submitted.firstName)
            .replace('{email}', submitted.email)}
        />
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-label={strings.formLabel}
      aria-busy={pending || undefined}
      data-lead-ready={ready ? 'true' : 'false'}
      data-variant={variant}
      onFocus={ensureToken}
      onSubmit={(event) => void handleSubmit(onValid)(event)}
      className="@container"
    >
      {status}

      {/* Honeypot: off-screen, hidden from assistive tech and from the tab order. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={fieldId('website')}>{strings.honeypot}</label>
        <input
          ref={honeypot}
          id={fieldId('website')}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div className="grid gap-x-5 gap-y-6 @xl:grid-cols-2 @xl:gap-y-7">
        <TextField
          id={fieldId('name')}
          label={strings.labels.name}
          error={errorText(errors.name?.message, 'name')}
          autoComplete="name"
          required
          maxLength={leadLimits.name.max}
          {...register('name')}
        />
        <TextField
          id={fieldId('email')}
          label={strings.labels.email}
          error={errorText(errors.email?.message, 'email')}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={leadLimits.email.max}
          {...register('email')}
        />
        <TextField
          id={fieldId('company')}
          label={strings.labels.company}
          error={errorText(errors.company?.message, 'company')}
          autoComplete="organization"
          required
          maxLength={leadLimits.company.max}
          className={short ? '@xl:col-span-2' : undefined}
          {...register('company')}
        />
        {short ? null : (
          <PhoneField
            id={fieldId('phone')}
            label={strings.labels.phone}
            countryLabel={strings.labels.phoneCountry}
            countries={strings.phoneCountries}
            country={phoneCountry}
            error={phoneError}
            invalid={{ country: Boolean(errors.phoneCountry), number: Boolean(errors.phone) }}
            countryProps={register('phoneCountry', { deps: ['phone'] })}
            numberProps={{ maxLength: leadLimits.phone.max, ...register('phone') }}
          />
        )}
        {/* The detail for "Other" sits right under the select, in the same grid cell. */}
        <div className="grid gap-y-4">
          <SelectField
            id={fieldId('businessType')}
            label={strings.labels.businessType}
            placeholder={strings.choose}
            options={strings.businessTypes}
            error={errorText(errors.businessType?.message, 'businessType')}
            required
            {...register('businessType', { deps: ['businessTypeOther'] })}
          />
          {businessType === 'other' ? (
            <TextField
              id={fieldId('businessTypeOther')}
              label={strings.labels.businessTypeOther}
              error={errorText(errors.businessTypeOther?.message, 'businessTypeOther')}
              autoComplete="off"
              required
              maxLength={leadLimits.businessTypeOther.max}
              {...register('businessTypeOther')}
            />
          ) : null}
        </div>
        <SelectField
          id={fieldId('monthlyVolume')}
          label={strings.labels.monthlyVolume}
          placeholder={strings.choose}
          options={strings.monthlyVolumes}
          error={errorText(errors.monthlyVolume?.message, 'monthlyVolume')}
          required
          {...register('monthlyVolume')}
        />
        {short ? null : (
          <TextField
            multiline
            id={fieldId('message')}
            label={strings.labels.message}
            error={errorText(errors.message?.message, 'message')}
            maxLength={leadLimits.message.max}
            className="@xl:col-span-2"
            {...register('message')}
          />
        )}
      </div>

      <div className="mt-7 grid gap-y-1 border-t border-hairline pt-6">
        <CheckboxField
          id={fieldId('consentPrivacy')}
          label={strings.consentPrivacy}
          error={errorText(errors.consentPrivacy?.message, 'consentPrivacy')}
          required
          {...register('consentPrivacy')}
        />
        <CheckboxField
          id={fieldId('consentMarketing')}
          label={strings.labels.consentMarketing}
          {...register('consentMarketing')}
        />
      </div>

      {turnstileSiteKey ? (
        <div className="mt-6">
          <TurnstileWidget
            ref={turnstile}
            siteKey={turnstileSiteKey}
            action="lead"
            locale={locale}
            active={engaged}
          />
        </div>
      ) : null}

      {formError ? (
        <div
          data-testid="lead-form-error"
          className="mt-7 flex items-start gap-3 rounded-field border border-ink/80 bg-[color-mix(in_oklab,var(--color-cream)_60%,white)] px-4 py-3.5 text-body text-ink"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
          <p>{withEmailLink(strings.errors[formError], strings.contactEmail)}</p>
        </div>
      ) : null}

      <div className="mt-8">
        <Button
          type="submit"
          aria-disabled={pending || undefined}
          className={cn('w-full @md:w-auto', pending && 'cursor-progress')}
        >
          <span className="inline-flex items-center gap-2.5">
            {pending ? (
              <LoaderCircle aria-hidden="true" className="size-[1.125rem] animate-spin" strokeWidth={2.25} />
            ) : null}
            {pending ? strings.pending : strings.submit}
          </span>
        </Button>
      </div>
    </form>
  );
}
