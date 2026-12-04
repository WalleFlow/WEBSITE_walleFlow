import { CreditCard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';
import { CardDots } from './CardDots';
import { SampleTag } from './SampleTag';

interface CheckoutSheetProps {
  /** "Sample checkout". */
  note: string;
  concept: string;
  amount: string;
  payLabel: string;
  /** hero: the 360 × 440 glass sheet of the Home hero; compact: step 1 of the journey. */
  size?: 'hero' | 'compact';
  className?: string;
}

/**
 * A generic hosted checkout in liquid glass (no third-party marks, no card digits). Decorative:
 * hidden from assistive technology, the surrounding copy says the same. In the hero, the sheet and
 * its Pay button carry the hooks of the CSS load choreography.
 */
export function CheckoutSheet({ note, concept, amount, payLabel, size = 'hero', className }: CheckoutSheetProps) {
  const t = useTranslations('mockups');
  const hero = size === 'hero';

  return (
    <div
      aria-hidden="true"
      data-hero-sheet={hero ? '' : undefined}
      className={cn(
        'glass squircle relative flex flex-col rounded-glass text-mist',
        hero ? 'w-full max-w-90 p-7' : 'w-full max-w-80 p-6',
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <SampleTag className="text-mist">{note}</SampleTag>
        <span className="flex size-6 items-center justify-center rounded-full border border-[rgb(255_255_255/0.16)]">
          <span className="size-1.5 rounded-full bg-teal" />
        </span>
      </div>

      <p className={cn('text-[0.9375rem] leading-snug', hero ? 'mt-auto pt-12' : 'mt-8')}>{concept}</p>
      <p
        className={cn(
          'tabular mt-2 leading-none font-black tracking-[-0.035em] text-white',
          hero ? 'text-[clamp(2.75rem,4vw,3.5rem)]' : 'text-[2.5rem]',
        )}
      >
        {amount}
      </p>

      <div
        className={cn(
          'flex items-center gap-3 border-y border-[rgb(255_255_255/0.12)] text-[0.9375rem]',
          hero ? 'mt-10 py-4' : 'mt-7 py-3.5',
        )}
      >
        <CreditCard aria-hidden="true" strokeWidth={1.5} className="size-5 shrink-0" />
        <span>{t('card')}</span>
        <CardDots />
      </div>

      <div
        data-hero-pay={hero ? '' : undefined}
        className={cn(
          'mt-5 flex items-center justify-center rounded-pill bg-teal font-bold text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.28),0_10px_28px_-14px_color-mix(in_oklab,var(--color-teal)_60%,transparent)]',
          hero ? 'h-13 text-[1.0625rem]' : 'h-12 text-base',
        )}
      >
        {payLabel}
      </div>
    </div>
  );
}
