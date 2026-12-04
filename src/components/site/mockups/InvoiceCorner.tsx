import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { QrPattern } from './QrPattern';
import { SampleTag } from './SampleTag';
import { Skeleton } from './Skeleton';

/** "With a QR code": the lower corner of an invoice with a decorative (non-scannable) QR. */
export function InvoiceCorner({ className }: { className?: string }) {
  const t = useTranslations('mockups');

  return (
    <div
      aria-hidden="true"
      className={cn(
        'w-48 rounded-tl-[4px] rounded-br-[14px] border border-forest/12 bg-white p-4 text-ink shadow-[0_24px_48px_-30px_color-mix(in_oklab,var(--color-forest)_45%,transparent)]',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-[0.75rem] font-bold">{t('invoice')}</span>
        <SampleTag className="h-5 px-2 text-[0.6875rem] text-muted">{t('sample')}</SampleTag>
      </div>
      <Skeleton className="mt-4 w-full" />
      <Skeleton className="mt-2 w-4/5" />
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-forest/10 pt-3">
        <span className="text-[0.6875rem] leading-tight text-muted">{t('scanToPay')}</span>
        <QrPattern seed="ways-invoice" className="size-16 text-ink" />
      </div>
    </div>
  );
}
