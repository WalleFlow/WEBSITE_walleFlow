import { useTranslations } from 'next-intl';

/** The conversion node on the current: a small glass capsule reading "USD → USDC". */
export function SceneCapsule() {
  const t = useTranslations('scene');
  return <span className="ps-capsule">{t('conversion')}</span>;
}
