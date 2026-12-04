import { CircleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

interface FieldErrorProps {
  id: string;
  message: string | undefined;
  /** Aligns the message with a checkbox label instead of the field edge. */
  indented?: boolean;
}

/** Inline error under a field: icon + text (not colour alone), referenced by aria-describedby. */
export function FieldError({ id, message, indented = false }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p
      id={id}
      className={cn(
        'flex items-start gap-2 text-small font-bold text-ink',
        indented ? 'pl-[2.375rem]' : 'mt-2.5',
      )}
    >
      <CircleAlert aria-hidden="true" className="mt-px size-[1.125rem] shrink-0" strokeWidth={2} />
      <span>{message}</span>
    </p>
  );
}
