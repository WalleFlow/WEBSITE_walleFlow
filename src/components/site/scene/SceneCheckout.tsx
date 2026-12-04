import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SceneDots } from './SceneDots';

interface SceneCheckoutProps {
  note: string;
  concept: string;
  amount: string;
  payLabel: string;
}

/**
 * The glass checkout of the scene (same language as mockups/CheckoutSheet): the card field fills
 * dot by dot, the Pay button presses itself and turns into "Approved".
 */
export function SceneCheckout({ note, concept, amount, payLabel }: SceneCheckoutProps) {
  const t = useTranslations('scene');
  const m = useTranslations('mockups');

  return (
    <div className="ps-sheet glass squircle">
      <span className="ps-tag">{note}</span>
      <span className="ps-sheet-mark">
        <span />
      </span>
      <p className="ps-concept">{concept}</p>
      <p className="ps-amount tabular">{amount}</p>
      <span className="ps-field-label">{m('card')}</span>
      <div className="ps-field">
        <span className="ps-mini">
          <span />
        </span>
        <span className="ps-number">
          <SceneDots groups={[4, 4, 4, 4]} typeFrom={0} />
        </span>
        <span className="ps-meta">
          <span className="ps-meta-item">
            <span>{t('expiry')}</span>
            <SceneDots groups={[2, 2]} typeFrom={17} separator />
          </span>
          <span className="ps-meta-item">
            <span>{t('cvc')}</span>
            <SceneDots groups={[3]} typeFrom={21} />
          </span>
        </span>
      </div>
      <div className="ps-pay">
        <span className="ps-pay-label">{payLabel}</span>
        <span className="ps-approved">
          <Check aria-hidden="true" strokeWidth={2.5} className="ps-approved-icon" />
          {t('approved')}
        </span>
      </div>
    </div>
  );
}
