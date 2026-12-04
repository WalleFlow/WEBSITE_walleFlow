import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { FieldError } from './FieldError';
import { controlClass, labelClass } from './fieldStyles';

type TextFieldProps = {
  id: string;
  label: string;
  error?: string;
  multiline?: boolean;
  className?: string;
} & (
  | ({ multiline?: false } & Omit<ComponentProps<'input'>, 'id' | 'className'>)
  | ({ multiline: true } & Omit<ComponentProps<'textarea'>, 'id' | 'className'>)
);

/** Labelled text input or textarea with its inline error. Pass `register()` props through. */
export function TextField({ id, label, error, multiline, className, ...rest }: TextFieldProps) {
  const errorId = `${id}-error`;
  const shared = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  } as const;

  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {multiline ? (
        <textarea
          {...(rest as ComponentProps<'textarea'>)}
          {...shared}
          rows={5}
          className={cn(controlClass, 'min-h-36 resize-y px-4 py-3.5 leading-[1.55]')}
        />
      ) : (
        <input {...(rest as ComponentProps<'input'>)} {...shared} className={cn(controlClass, 'h-14 px-4')} />
      )}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
