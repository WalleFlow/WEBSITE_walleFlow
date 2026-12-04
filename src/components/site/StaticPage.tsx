import { setRequestLocale } from 'next-intl/server';
import { getDefaultPage, type PageKey } from '@/content/defaults';
import type { AppLocale } from '@/lib/i18n/routing';
import { HomeHeroActions } from './HomeHeroActions';
import { PageHero } from './PageHero';

interface StaticPageProps {
  locale: AppLocale;
  pageKey: PageKey;
}

/** Server component shared by every (site) page while only the hero exists (phase 1). */
export function StaticPage({ locale, pageKey }: StaticPageProps) {
  setRequestLocale(locale);
  const { title, lead } = getDefaultPage(locale, pageKey);

  if (pageKey === 'home') {
    return (
      <PageHero title={title} lead={lead} size="display">
        <HomeHeroActions />
      </PageHero>
    );
  }

  return <PageHero title={title} lead={lead} />;
}
