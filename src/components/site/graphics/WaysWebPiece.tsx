import { Check, Lock, MousePointer2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SampleTag } from '../mockups/SampleTag';
import { Skeleton } from '../mockups/Skeleton';

/**
 * "On your website": a browser window (no address, no brand) around a hosted checkout. In the
 * loop a cursor travels to "Pay", presses it and the button confirms. Decorative; the base state
 * (cursor resting on the button) is the static composition.
 */
export function WaysWebPiece({ amount }: { amount: string }) {
  const t = useTranslations('mockups');
  const tWays = useTranslations('diagram.ways');

  return (
    <div aria-hidden="true" className="ways-art">
      <div className="absolute inset-0 overflow-hidden rounded-[16px] border border-forest/12 bg-white text-ink shadow-[0_1px_0_rgb(255_255_255),0_28px_56px_-30px_color-mix(in_oklab,var(--color-forest)_50%,transparent)]">
        <div className="flex h-9 items-center gap-1.5 border-b border-forest/10 bg-cream/70 px-3.5">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-2 rounded-full bg-forest/15" />
          ))}
          <span className="ml-3 flex h-5.5 flex-1 items-center gap-1.5 rounded-pill bg-white px-2.5 text-muted">
            <Lock strokeWidth={1.5} className="size-3" />
            <Skeleton className="h-1.5 w-20" />
          </span>
        </div>
        <div className="flex flex-col px-5 pt-4">
          <div className="flex items-center justify-between">
            <Skeleton className="w-24" />
            <SampleTag className="h-5.5 px-2 text-[0.75rem] text-muted">{t('sample')}</SampleTag>
          </div>
          <span className="mt-3.5 text-[1.875rem] leading-none font-black tracking-[-0.03em] tabular">
            {amount}
          </span>
          <Skeleton className="mt-3.5 w-full" />
          <Skeleton className="mt-2 w-2/3" />
          <span data-ways-pay="" className="relative mt-4 block h-10">
            <span className="flex h-full items-center justify-center rounded-pill bg-forest text-[0.875rem] font-bold text-white">
              {t('payAmount', { amount })}
            </span>
            <span
              data-ways-approved=""
              className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-pill bg-teal text-[0.875rem] font-bold text-ink"
            >
              <Check strokeWidth={2.5} className="size-4" />
              {tWays('approved')}
            </span>
          </span>
        </div>
      </div>
      {/* The cursor rests on the Pay button (bottom-right third). */}
      <span data-ways-cursor="" className="absolute top-[186px] left-[214px] block">
        <span data-ways-ripple="" className="ways-ripple" />
        <MousePointer2
          strokeWidth={1.5}
          className="relative size-6 fill-white text-ink drop-shadow-[0_2px_3px_rgb(0_0_0/0.25)]"
        />
      </span>
    </div>
  );
}
