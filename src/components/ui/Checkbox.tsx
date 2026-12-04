import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  hint?: ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, hint, className, id, ...props },
  ref,
) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-2.5 text-[0.9375rem] text-ink', className)} htmlFor={id}>
      <input
        ref={ref}
        id={id}
        type="checkbox"
        className="mt-[3px] size-4 shrink-0 cursor-pointer accent-forest"
        {...props}
      />
      <span>
        <span className="font-bold">{label}</span>
        {hint ? <span className="block text-[0.8125rem] text-muted">{hint}</span> : null}
      </span>
    </label>
  );
});
