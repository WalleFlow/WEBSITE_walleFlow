import { useTranslations } from 'next-intl';
import { Button } from './Button';

/** Home hero calls to action and the beta note (provisional until phase 3). */
export function HomeHeroActions() {
  const t = useTranslations('common');

  return (
    <>
      <div className="mt-[clamp(32px,5vh,48px)] flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center">
        <Button href="/contact">{t('requestAccess')}</Button>
        <Button href="/how-it-works" variant="secondary">
          {t('seeHowItWorks')}
        </Button>
      </div>
      <p className="mt-5 text-base text-fg-muted">{t('betaNote')}</p>
    </>
  );
}
