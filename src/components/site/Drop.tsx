import { cn } from '@/lib/cn';

/** The drop: money in movement. Teal, with a gold twin that appears only once settled. */
export function Drop({ className, ...rest }: { className?: string } & Record<`data-${string}`, string>) {
  return (
    <span className={cn('drop', className)} {...rest}>
      <span data-drop-gold="" />
    </span>
  );
}
