import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { FieldError } from './FieldError';
import { controlClass, labelClass } from './fieldStyles';

interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id' | 'className' | 'children'> {
  id: string;
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  error?: string;
  className?: string;
}

/** Native select (accessible, mobile pickers) styled as a 56px field with a chevron. */
export function SelectField({ id, label, placeholder, options, error, className, ...rest }: SelectFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <select
          {...rest}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(controlClass, 'h-14 cursor-pointer appearance-none pr-12 pl-4 invalid:text-muted')}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value} className="text-ink">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted"
        />
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
