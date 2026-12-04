import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'neutral' | 'forest' | 'teal' | 'gold' | 'muted';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-mist text-ink border-forest/10',
  forest: 'bg-forest text-white border-forest',
  teal: 'bg-teal/15 text-forest border-teal/40',
  gold: 'bg-gold/15 text-ink border-gold/60',
  muted: 'bg-transparent text-muted border-forest/15',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border px-2.5 text-[0.75rem] font-bold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
