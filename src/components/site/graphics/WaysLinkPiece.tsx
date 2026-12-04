import { Link2, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SampleTag } from '../mockups/SampleTag';
import { Skeleton } from '../mockups/Skeleton';

/**
 * "With a payment link": a message thread. In the loop the customer's message arrives, then the
 * business's bubble with the payment link, its preview unfolds and a tap ripple marks it.
 * Placeholder bars instead of invented copy. Decorative; the base state is the whole thread.
 */
export function WaysLinkPiece({ amount }: { amount: string }) {
  const t = useTranslations('mockups');

  return (
    <div aria-hidden="true" className="ways-art">
      <div
        data-ways-msg="in"
        className="absolute top-1 left-0 w-38 rounded-[18px] rounded-bl-[6px] border border-forest/10 bg-white p-3.5 shadow-[0_12px_28px_-22px_color-mix(in_oklab,var(--color-forest)_60%,transparent)]"
      >
        <Skeleton className="w-full" />
        <Skeleton className="mt-2 w-3/5" />
      </div>

      <div
        data-ways-msg="out"
        className="absolute top-[54px] right-0 w-50 rounded-[18px] rounded-br-[6px] bg-forest p-3 text-white shadow-[0_18px_40px_-24px_color-mix(in_oklab,var(--color-forest)_70%,transparent)]"
      >
        <Skeleton className="ml-0.5 w-4/5 bg-white/22" />
        <span className="mt-3 flex h-9 items-center gap-2 rounded-pill bg-white/10 pr-3 pl-2.5 text-[0.8125rem] font-bold">
          <Link2 strokeWidth={1.5} className="size-4 text-teal" />
          {t('paymentLink')}
        </span>
      </div>

      <div
        data-ways-preview=""
        className="absolute top-[150px] right-0 w-50 rounded-[16px] border border-forest/12 bg-white px-3.5 py-3 text-ink shadow-[0_18px_40px_-26px_color-mix(in_oklab,var(--color-forest)_60%,transparent)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-muted">
            <Lock strokeWidth={1.5} className="size-3" />
            <Skeleton className="h-1.5 w-14" />
          </span>
          <SampleTag className="h-5 px-2 text-[0.75rem] text-muted">{t('sample')}</SampleTag>
        </div>
        <span className="mt-2.5 block text-[1.375rem] leading-none font-black tracking-[-0.03em] tabular">
          {amount}
        </span>
        <span data-ways-tap="" className="absolute top-[68%] left-[78%] block">
          <span data-ways-ripple="" className="ways-ripple" />
          <span data-ways-finger="" className="ways-finger" />
        </span>
      </div>
    </div>
  );
}
