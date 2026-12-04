import { cn } from '@/lib/cn';

/** A neutral text placeholder bar inside a mockup (no invented copy). */
export function Skeleton({ className }: { className?: string }) {
  return <span className={cn('block h-2 rounded-pill bg-ink/8', className)} />;
}
