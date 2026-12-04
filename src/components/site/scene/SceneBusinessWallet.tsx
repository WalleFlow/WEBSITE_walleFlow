import { useTranslations } from 'next-intl';
import { SceneBalance } from './SceneBalance';

/**
 * The business wallet (same language as mockups/WalletCard): the drop lands, a single gold flash,
 * the balance rolls up to the sample amount and the status reads "Settled".
 */
export function SceneBusinessWallet() {
  const t = useTranslations('scene');
  const m = useTranslations('mockups');

  return (
    <div className="ps-wallet squircle">
      <span className="ps-flash" />
      <span className="ps-wallet-label">{m('walletLabel')}</span>
      <span className="ps-status">
        <span className="ps-status-dot" />
        {t('steps.settled')}
      </span>
      <p className="ps-balance">
        <span className="ps-balance-value tabular">
          {m('walletSign')} <SceneBalance value={m('walletAmount')} />
        </span>
        <span className="ps-balance-currency">{m('walletCurrency')}</span>
      </p>
      <span className="ps-wallet-foot">{m('netOfFees')}</span>
    </div>
  );
}
