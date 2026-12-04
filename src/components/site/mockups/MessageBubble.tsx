import { Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { SampleTag } from './SampleTag';
import { Skeleton } from './Skeleton';

/** "With a payment link": a sent message carrying a payment-link chip. */
export function MessageBubble({ className }: { className?: string }) {
  const t = useTranslations('mockups');

  return (
    <div aria-hidden="true" className={cn('flex w-56 flex-col items-end gap-2', className)}>
      <SampleTag className="h-5 px-2 text-[0.6875rem] text-muted">{t('sample')}</SampleTag>
      <div className="w-full rounded-[20px] rounded-br-[6px] bg-forest p-3.5 text-white shadow-[0_18px_40px_-24px_color-mix(in_oklab,var(--color-forest)_70%,transparent)]">
        <Skeleton className="w-full bg-white/22" />
        <Skeleton className="mt-2 w-3/5 bg-white/22" />
        <span className="mt-3.5 flex h-9 items-center gap-2 rounded-pill bg-white/10 pr-3 pl-2.5 text-[0.8125rem] font-bold">
          <Link2 strokeWidth={1.5} className="size-4 text-teal" />
          {t('paymentLink')}
        </span>
      </div>
    </div>
  );
}
