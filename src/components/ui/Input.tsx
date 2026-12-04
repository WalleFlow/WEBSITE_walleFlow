import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const fieldClasses =
  'w-full rounded-[10px] border border-forest/20 bg-white px-3 text-[0.9375rem] text-ink ' +
  'placeholder:text-muted/70 transition-colors duration-150 hover:border-forest/35 ' +
  'focus-visible:border-forest focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-forest/25 ' +
  'aria-[invalid=true]:border-gold disabled:bg-mist/50 disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(fieldClasses, 'h-10', className)} {...props} />;
  },
);
