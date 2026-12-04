import { ctaAttributes } from '@/lib/tracking/cta';
import { useTranslations } from 'next-intl';
import { Button } from './Button';
import { PageHero } from './PageHero';

/**
 * 404: an entry missing from the ledger. The same header as every inner page (the ledger line in
 * column 2, a hollow node at the H1), then the message and a locale-aware way home.
 */
export function NotFound() {
  const t = useTranslations('notFound');

  return (
    <PageHero title={t('title')} lead={t('body')} tall>
      <div className="mt-10">
        <Button href="/" {...ctaAttributes('back_home', 'not_found')}>
          {t('cta')}
        </Button>
      </div>
    </PageHero>
  );
}
