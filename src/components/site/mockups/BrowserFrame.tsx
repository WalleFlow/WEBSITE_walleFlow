import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { SampleTag } from './SampleTag';
import { Skeleton } from './Skeleton';

interface BrowserFrameProps {
  amount: string;
  className?: string;
}

/** "On your website": a browser window (no address, no brand) around a mini hosted checkout. */
export function BrowserFrame({ amount, className }: BrowserFrameProps) {
  const t = useTranslations('mockups');

  return (
    <div
      aria-hidden="true"
      className={cn(
        'w-66 overflow-hidden rounded-[14px] border border-forest/12 bg-white text-ink shadow-[0_1px_0_rgb(255_255_255),0_24px_48px_-28px_color-mix(in_oklab,var(--color-forest)_45%,transparent)]',
        className,
      )}
    >
      <div className="flex items-center gap-1.5 border-b border-forest/10 bg-cream/60 px-3 py-2.5">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="size-2 rounded-full bg-forest/15" />
        ))}
        <span className="ml-3 flex h-5 flex-1 items-center gap-1.5 rounded-pill bg-white px-2 text-muted">
          <Lock strokeWidth={1.5} className="size-3" />
          <Skeleton className="h-1.5 w-16" />
        </span>
      </div>
      <div className="flex flex-col p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="w-20" />
          <SampleTag className="h-5 px-2 text-[0.6875rem] text-muted">{t('sample')}</SampleTag>
        </div>
        <span className="tabular mt-5 text-[1.75rem] leading-none font-black tracking-[-0.03em]">{amount}</span>
        <Skeleton className="mt-4 w-full" />
        <Skeleton className="mt-2 w-2/3" />
        <span className="mt-5 flex h-9 items-center justify-center rounded-pill bg-forest text-[0.8125rem] font-bold text-white">
          {t('pay')}
        </span>
      </div>
    </div>
  );
}
