import { Check } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { FieldError } from './FieldError';

interface CheckboxFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'type' | 'className'> {
  id: string;
  label: ReactNode;
  error?: string;
  className?: string;
}

/** 24px checkbox inside a ≥44px tall label; the label may contain a link (Privacy Policy). */
export function CheckboxField({ id, label, error, className, ...rest }: CheckboxFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className={className}>
      <div className="flex min-h-11 items-start gap-3.5 py-2.5">
        <span className="relative grid size-6 shrink-0 place-items-center">
          <input
            {...rest}
            id={id}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={
              'peer absolute inset-0 size-6 cursor-pointer appearance-none rounded-[7px] border bg-white ' +
              'border-[color-mix(in_oklab,var(--color-forest)_32%,transparent)] ' +
              'transition-[background-color,border-color] duration-200 ease-(--ease-ios) ' +
              'hover:border-forest checked:border-forest checked:bg-forest ' +
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ' +
              'aria-invalid:border-ink aria-invalid:shadow-[inset_0_0_0_1px_var(--color-ink)]'
            }
          />
          <Check
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none relative size-4 scale-50 text-white opacity-0 transition-[opacity,scale] duration-(--duration-spring-ui) ease-(--ease-spring-ui) peer-checked:scale-100 peer-checked:opacity-100"
          />
        </span>
        <label htmlFor={id} className="-mt-px cursor-pointer text-body text-ink">
          {label}
        </label>
      </div>
      <FieldError id={errorId} message={error} indented />
    </div>
  );
}
