import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import {
  phoneDialCodes,
  type PhoneCountryCode,
  type PhoneCountryOption,
} from '@/lib/phone/countries';
import { FieldError } from './FieldError';
import { controlClass, labelTextClass } from './fieldStyles';

interface PhoneFieldProps {
  /** Id of the number input; the select and the legend derive theirs from it. */
  id: string;
  /** Visible label of the group, e.g. "Phone (optional)". */
  label: string;
  /** Accessible name of the calling-code select, e.g. "Country code" (visually hidden). */
  countryLabel: string;
  countries: PhoneCountryOption[];
  /** Selected country, for the compact "US +1" shown on the closed select. */
  country: PhoneCountryCode | undefined;
  /** One message for the group, shown under both controls and referenced by both. */
  error?: string;
  /** Which control the error belongs to (a rejected country only happens with a tampered value). */
  invalid?: { country: boolean; number: boolean };
  countryProps: Omit<ComponentProps<'select'>, 'id' | 'className' | 'children'>;
  numberProps: Omit<ComponentProps<'input'>, 'id' | 'className' | 'type'>;
  className?: string;
}

/**
 * Phone as a group (docs/02 · ContactForm): a narrow calling-code select next to the number.
 * The legend is the one visible label; it names the group and the number input, and the select
 * has its own visually hidden label. A native select keeps mobile pickers and keyboard support:
 * its options read "<country> (+<code>)", and while closed it shows a compact "US +1" drawn on
 * top (its own text is transparent; in forced-colors mode the native text shows instead).
 */
export function PhoneField({
  id,
  label,
  countryLabel,
  countries,
  country,
  error,
  invalid = { country: false, number: false },
  countryProps,
  numberProps,
  className,
}: PhoneFieldProps) {
  const legendId = `${id}-legend`;
  const countryId = `${id}-country`;
  const errorId = `${id}-error`;
  const compact = country ? `${country} +${phoneDialCodes[country]}` : '';

  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend id={legendId} className={labelTextClass}>
        {label}
      </legend>
      <div className="mt-2.5 flex gap-2.5">
        <div className="relative w-[7.5rem] shrink-0">
          <label htmlFor={countryId} className="sr-only">
            {countryLabel}
          </label>
          <select
            {...countryProps}
            id={countryId}
            autoComplete="tel-country-code"
            aria-invalid={invalid.country || undefined}
            aria-describedby={error ? errorId : undefined}
            // The options keep the ink colour in desktop dropdowns that inherit it from the select.
            className={cn(
              controlClass,
              'h-14 cursor-pointer appearance-none pr-9 pl-4 text-transparent [&>option]:text-ink',
            )}
          >
            {countries.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-9 left-4 flex items-center overflow-hidden text-body whitespace-nowrap text-ink forced-colors:hidden"
          >
            {compact}
          </span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={1.75}
            className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted"
          />
        </div>
        <input
          {...numberProps}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          aria-labelledby={legendId}
          aria-invalid={invalid.number || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(controlClass, 'h-14 min-w-0 flex-1 px-4')}
        />
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
