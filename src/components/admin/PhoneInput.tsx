'use client';

import { useState, useSyncExternalStore } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  isPhoneCountryCode,
  phoneCountryOptions,
  phoneDialCodes,
  splitE164,
  type PhoneCountryCode,
  type PhoneCountryOption,
} from '@/lib/phone/countries';
import { normalizePhone } from '@/lib/validation/lead';

interface Parts {
  country: PhoneCountryCode;
  national: string;
}

/** What the field stores: E.164 when the number is valid, the text as typed otherwise (zod flags it). */
function compose({ country, national }: Parts): string {
  const typed = national.trim();
  if (typed === '') return '';
  return normalizePhone(typed, country) ?? typed;
}

const noSubscription = () => () => undefined;

/**
 * Country options, built in the browser only: Node and the browser ship different ICU data, so
 * names and order can differ (e.g. Hong Kong) and a server-rendered list would not hydrate. The
 * server renders just the selected code; the full Spanish list replaces it on hydration.
 */
function useCountryOptions(selected: PhoneCountryCode): PhoneCountryOption[] {
  const hydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  return hydrated
    ? phoneCountryOptions('es')
    : [{ value: selected, label: `${selected} (+${phoneDialCodes[selected]})` }];
}

/**
 * Phone setting of the admin (e.g. WhatsApp): a calling-code select and the national number,
 * stored as one E.164 string. Same rules as the contact form (`normalizePhone`). The admin is
 * Spanish only, so the country names are Spanish.
 */
export function PhoneInput({
  id,
  value,
  onChange,
  countryLabel,
  ...aria
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
  /** Accessible name of the select, e.g. "Código de país". */
  countryLabel: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}) {
  const [parts, setParts] = useState<Parts>(() => splitE164(value));
  const [synced, setSynced] = useState(value);
  // A value set from outside (discarded changes, reload) refills both controls.
  if (value !== synced) {
    setSynced(value);
    if (value !== compose(parts)) setParts(splitE164(value));
  }

  const options = useCountryOptions(parts.country);

  const update = (next: Parts) => {
    setParts(next);
    onChange(compose(next));
  };

  return (
    // One group named like the field, so the select is announced as part of it.
    <div role="group" aria-label={aria['aria-label']} className="flex min-w-0 gap-2">
      {/* Widths live on wrappers: the controls are `w-full` and `cn` does not merge utilities. */}
      <div className="w-44 shrink-0">
        <Select
          id={`${id}-country`}
          aria-label={countryLabel}
          aria-describedby={aria['aria-describedby']}
          autoComplete="off"
          value={parts.country}
          onChange={(event) => {
            if (isPhoneCountryCode(event.target.value))
              update({ ...parts, country: event.target.value });
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>
      <div className="min-w-0 flex-1">
        <Input
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          maxLength={32}
          value={parts.national}
          onChange={(event) => update({ ...parts, national: event.target.value })}
          {...aria}
        />
      </div>
    </div>
  );
}
