import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { CtaBand } from '@/components/site/CtaBand';
import { CustodySection } from '@/components/site/home/CustodySection';
import { FaqSection } from '@/components/site/home/FaqSection';
import { HomeHero } from '@/components/site/home/HomeHero';
import { HomeMotion } from '@/components/site/home/HomeMotion';
import { JourneyOverlay } from '@/components/site/home/JourneyOverlay';
import { JourneySection } from '@/components/site/home/JourneySection';
import { SolutionsSection } from '@/components/site/home/SolutionsSection';
import { WaitSection } from '@/components/site/home/WaitSection';
import { WaysSection } from '@/components/site/home/WaysSection';
import { NODE_KEYS } from '@/components/site/home/journey';
import { getFaqs, getPageContent, getSection } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'home', { absoluteTitle: true });
}

/**
 * Home: the liquid ledger. One line runs down the page; the drop leaves the hero's Pay button,
 * travels the line as you scroll and settles, gold, in the merchant's wallet (docs/02,
 * docs/plans/fase-03.md). Server-rendered with final states; HomeMotion adds the motion.
 */
export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const [home, global, faqs, rentals, construction, restaurants] = await Promise.all([
    getPageContent('home', locale),
    getPageContent('global', locale),
    getFaqs(locale, { scope: 'home' }),
    getSection('rentals', 'mockup', locale),
    getSection('construction-home-services', 'mockup', locale),
    getSection('restaurants-bars', 'mockup', locale),
  ]);

  return (
    <>
      <div data-home="" data-step="1" data-lit={NODE_KEYS.join(' ')} className="relative isolate">
        {/* Over the cream page: forest under white (HomeMotion stacks them). */}
        <div aria-hidden="true" data-blend-layer="forest" className="bg-forest" />
        <div aria-hidden="true" data-blend-layer="white" className="bg-white" />

        <HomeHero hero={home.hero} betaNote={global.betaNote.text} />
        <WaitSection wait={home.wait} footnote={global.settlementFootnote.text} />
        <JourneySection how={home.how} mockup={home.hero.mockup} />
        <WaysSection ways={home.ways} amount={home.hero.mockup.amount} />
        <CustodySection custody={home.custody} />
        <SolutionsSection
          solutions={home.solutions}
          mockups={{
            rentals,
            'construction-home-services': construction,
            'restaurants-bars': restaurants,
          }}
        />
        <FaqSection faq={home.faq} faqs={faqs} locale={locale} home />
        <CtaBand locale={locale} elbow homeSection />

        <JourneyOverlay />
        <HomeMotion />
      </div>
      <PageJsonLd routeKey="home" locale={locale} faqs={faqs} />
    </>
  );
}
