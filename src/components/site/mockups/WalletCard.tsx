import { useTranslations } from 'next-intl';
import { cn } from '@/lib/cn';

interface WalletCardProps {
  /** Status label once settled ("Settled"). */
  settledLabel: string;
  className?: string;
}

/**
 * Step 3: the merchant's wallet receiving the settlement. The balance counts up and a single gold
 * flash marks the moment (HomeMotion). The server renders the final state.
 */
export function WalletCard({ settledLabel, className }: WalletCardProps) {
  const t = useTranslations('mockups');

  return (
    <div
      aria-hidden="true"
      className={cn(
        'squircle relative w-full max-w-90 rounded-card border border-[rgb(255_255_255/0.1)] bg-forest-abyss p-7 text-mist shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_24px_60px_-30px_rgb(0_0_0/0.7)]',
        className,
      )}
    >
      <span
        data-wallet-flash=""
        className="pointer-events-none absolute -inset-px rounded-card shadow-[0_0_0_1px_var(--color-gold),0_0_56px_-10px_var(--color-gold)]"
      />
      <span className="text-[0.9375rem] font-bold text-white">{t('walletLabel')}</span>
      <p className="mt-12 flex items-baseline gap-2.5 text-white">
        <span className="tabular text-[clamp(2.5rem,3.4vw,3rem)] leading-none font-black tracking-[-0.035em]">
          {t('walletSign')} <span data-wallet-value="">{t('walletAmount')}</span>
        </span>
        <span className="text-lg font-bold">{t('walletCurrency')}</span>
      </p>
      <div className="mt-9 flex items-center justify-between gap-4 border-t border-[rgb(255_255_255/0.1)] pt-4 text-small">
        <span>{t('netOfFees')}</span>
        <span data-record-row="settled" data-wallet-status="" className="flex items-center gap-2 font-bold text-white">
          <span className="relative size-2 rounded-full bg-teal">
            <span data-drop-gold="" className="absolute inset-0 rounded-full bg-gold opacity-0 transition-opacity duration-500" />
          </span>
          {settledLabel}
        </span>
      </div>
    </div>
  );
}
