import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { CtaBand } from '@/components/site/CtaBand';
import { VerticalsGraphic } from '@/components/site/graphics/VerticalsGraphic';
import { PageHero } from '@/components/site/PageHero';
import { SettlementFootnote, hasSettlementClaim } from '@/components/site/SettlementText';
import { SolutionPanel } from '@/components/site/SolutionPanel';
import { getSection } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'solutions');
}

export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const [hero, footnote, solutions, rentals, construction, restaurants] = await Promise.all([
    getSection('solutions', 'hero', locale),
    getSection('global', 'settlementFootnote', locale),
    getSection('home', 'solutions', locale),
    getSection('rentals', 'mockup', locale),
    getSection('construction-home-services', 'mockup', locale),
    getSection('restaurants-bars', 'mockup', locale),
  ]);
  const mockups = {
    rentals,
    'construction-home-services': construction,
    'restaurants-bars': restaurants,
  };

  return (
    <>
      <PageHero title={hero.title} lead={hero.lead} graphic={<VerticalsGraphic />} tall />
      <section data-surface="forest" className="relative">
        <div className="container-site section-y">
          <div className="grid-site gap-y-[clamp(80px,10vw,144px)]">
            {solutions.items.map((item, index) => (
              <SolutionPanel
                key={item.route}
                slug={item.route}
                title={item.title}
                body={item.body}
                linkLabel={solutions.linkLabel}
                mockup={mockups[item.route]}
                tone={index === 1 ? 'forest' : 'white'}
                offset={index === 1 ? 'right' : 'left'}
                headingLevel={2}
              />
            ))}
            {solutions.items.some((item) => hasSettlementClaim(item.body)) ? (
              <SettlementFootnote
                text={footnote.text}
                className="col-span-4 md:col-span-10 md:col-start-2 lg:col-span-9 lg:col-start-2"
              />
            ) : null}
          </div>
        </div>
      </section>
      <CtaBand locale={locale} />
      <PageJsonLd routeKey="solutions" locale={locale} />
    </>
  );
}
