import { CircleCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SolutionSlug } from '@/lib/routes';
import { cn } from '@/lib/cn';
import { QrPattern } from './QrPattern';
import { SampleTag } from './SampleTag';

export interface SolutionMockupData {
  label: string;
  amount: string;
  tag: string;
  showQr: boolean;
}

interface SolutionMockupProps {
  slug: SolutionSlug;
  data: SolutionMockupData;
  className?: string;
}

/**
 * Contextual mockup of a vertical: a deposit receipt (rentals), an invoice with a QR code
 * (construction and home services) and an online order (restaurants and bars). Copy comes from
 * the vertical's `mockup` content section; decorative and hidden from assistive technology.
 */
export function SolutionMockup({ slug, data, className }: SolutionMockupProps) {
  const t = useTranslations('mockups');
  const kicker = slug === 'construction-home-services' ? t('invoice') : slug === 'rentals' ? t('deposit') : null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'squircle relative w-full max-w-76 rounded-card border border-forest/10 bg-white p-6 text-ink shadow-[0_1px_0_rgb(255_255_255),0_30px_60px_-32px_color-mix(in_oklab,var(--color-forest-abyss)_60%,transparent)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.75rem] font-bold text-muted">{kicker}</span>
        <SampleTag className="text-muted">{data.tag}</SampleTag>
      </div>
      <p className="mt-6 text-[0.9375rem] leading-snug font-bold">{data.label}</p>
      <p className="tabular mt-2 text-[2.25rem] leading-none font-black tracking-[-0.035em]">{data.amount}</p>

      {data.showQr ? (
        <div className="mt-6 flex items-end justify-between gap-4 border-t border-forest/10 pt-4">
          <span className="text-small text-muted">{t('scanToPay')}</span>
          <QrPattern seed={`${slug}-${data.label}`} className="size-20 text-ink" />
        </div>
      ) : slug === 'rentals' ? (
        <p className="mt-6 flex items-center gap-2 border-t border-forest/10 pt-4 text-small font-bold">
          <CircleCheck strokeWidth={1.5} className="size-4.5 text-forest" />
          {t('paid')}
        </p>
      ) : (
        <span className="mt-6 flex h-11 items-center justify-center rounded-pill bg-forest text-[0.9375rem] font-bold text-white">
          {t('payAmount', { amount: data.amount })}
        </span>
      )}
    </div>
  );
}
