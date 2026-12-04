import { cn } from '@/lib/cn';

interface SampleTagProps {
  children: string;
  className?: string;
}

/** The "Sample" / "Ejemplo" label every product mockup carries (CLAUDE.md rule 2). */
export function SampleTag({ children, className }: SampleTagProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-pill border border-current/25 px-2.5 text-[0.75rem] leading-none font-bold tracking-[0.02em]',
        className,
      )}
    >
      {children}
    </span>
  );
}
