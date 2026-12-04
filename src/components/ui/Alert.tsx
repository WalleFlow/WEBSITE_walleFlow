import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type AlertTone = 'info' | 'success' | 'warning';

const styles: Record<AlertTone, string> = {
  info: 'border-forest/15 bg-mist/70',
  success: 'border-teal/50 bg-teal/10',
  warning: 'border-gold/70 bg-gold/10',
};

const icons = { info: Info, success: CircleCheck, warning: CircleAlert } as const;

export function Alert({
  tone = 'info',
  children,
  className,
  live = false,
}: {
  tone?: AlertTone;
  children: ReactNode;
  className?: string;
  /** Announce dynamic messages to screen readers. */
  live?: boolean;
}) {
  const Icon = icons[tone];
  return (
    <div
      role={live ? (tone === 'warning' ? 'alert' : 'status') : undefined}
      className={cn('flex items-start gap-2.5 rounded-[12px] border px-3.5 py-3 text-[0.875rem] text-ink', styles[tone], className)}
    >
      <Icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', tone === 'warning' ? 'text-gold' : 'text-forest')} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
