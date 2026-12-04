import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QrPattern } from '../mockups/QrPattern';
import { SampleTag } from '../mockups/SampleTag';
import { Skeleton } from '../mockups/Skeleton';

const CORNERS = [
  'top-0 left-0 border-t-2 border-l-2',
  'top-0 right-0 border-t-2 border-r-2',
  'bottom-0 left-0 border-b-2 border-l-2',
  'bottom-0 right-0 border-r-2 border-b-2',
] as const;

/**
 * "With a QR code": an invoice with a decorative (non-scannable) QR and a phone outline that
 * frames it in its viewfinder. In the loop the phone comes in, a scan line sweeps the code and a
 * check confirms it. Decorative; the base state is the scanned composition.
 */
export function WaysQrPiece({ amount }: { amount: string }) {
  const t = useTranslations('mockups');

  return (
    <div aria-hidden="true" className="ways-art">
      <div className="absolute top-2 left-0 w-44 rounded-[16px] border border-forest/12 bg-white p-4 text-ink shadow-[0_24px_48px_-30px_color-mix(in_oklab,var(--color-forest)_50%,transparent)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.8125rem] font-bold">{t('invoice')}</span>
          <SampleTag className="h-5 px-2 text-[0.75rem] text-muted">{t('sample')}</SampleTag>
        </div>
        <Skeleton className="mt-3.5 w-full" />
        <Skeleton className="mt-2 w-3/5" />
        <span className="mt-3 block text-[1.25rem] leading-none font-black tracking-[-0.03em] tabular">
          {amount}
        </span>
        <div className="mt-3 flex items-end justify-between gap-2 border-t border-forest/10 pt-3">
          <span className="text-[0.8125rem] leading-tight text-muted">{t('scanToPay')}</span>
          <QrPattern seed="ways-invoice" className="size-16 shrink-0 text-ink" />
        </div>
      </div>

      <div
        data-ways-phone=""
        className="absolute top-1 right-1 h-[208px] w-[108px] rounded-[22px] border-2 border-ink/75 bg-cream p-2 shadow-[0_24px_40px_-24px_color-mix(in_oklab,var(--color-forest)_70%,transparent)]"
      >
        <span className="mx-auto block h-1.5 w-8 rounded-pill bg-ink/60" />
        <span
          data-ways-check=""
          className="mx-auto mt-4 flex size-7 items-center justify-center rounded-full bg-teal text-ink"
        >
          <Check strokeWidth={2.5} className="size-4" />
        </span>
        <span className="relative mx-auto mt-4 block size-[76px]">
          {CORNERS.map((corner) => (
            <span key={corner} className={`absolute size-3.5 border-ink/45 ${corner}`} />
          ))}
          <span data-ways-lock="" className="absolute inset-0">
            {CORNERS.map((corner) => (
              <span key={corner} className={`absolute size-3.5 border-teal ${corner}`} />
            ))}
          </span>
          <QrPattern seed="ways-invoice" className="absolute inset-2.5 size-14 text-ink" />
          <span data-ways-scan="" className="ways-scan" />
        </span>
      </div>
    </div>
  );
}
