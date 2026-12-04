import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';

/** Stage A: minimal localized 404. The designed NotFound component arrives in stage B. */
export default async function LocaleNotFound() {
  const t = await getTranslations('notFound');

  return (
    <main id="main">
      <h1>{t('title')}</h1>
      <p>{t('body')}</p>
      <Link href="/">{t('cta')}</Link>
    </main>
  );
}
