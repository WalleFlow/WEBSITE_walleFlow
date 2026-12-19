import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { CtaBand } from '@/components/site/CtaBand';
import { FaqSection } from '@/components/site/home/FaqSection';
import { MoneyTable } from '@/components/site/how/MoneyTable';
import { OpenBook } from '@/components/site/how/OpenBook';
import { StartSteps } from '@/components/site/how/StartSteps';
import { FlowDiagram } from '@/components/site/graphics/FlowDiagram';
import { LedgerRail } from '@/components/site/LedgerRail';
import { PageHero } from '@/components/site/PageHero';
import { bodyColumn, bodyColumnFlush, PageSection, riseStyle } from '@/components/site/PageSection';
import { getFaqs, getPageContent, getSection } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'how-it-works');
}

export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const [how, faq, faqs] = await Promise.all([
    getPageContent('how-it-works', locale),
    getSection('home', 'faq', locale),
    getFaqs(locale),
  ]);

  return (
    <>
      <PageHero title={how.hero.title} lead={how.hero.lead} tall />

      {/* Where the money goes, right under the header: the same diagram as the Home custody section. */}
      <div data-surface="cream" className="relative pb-[clamp(72px,10vw,128px)]">
        <LedgerRail />
        <div className="container-site">
          <div className="grid-site">
            <div data-rise="" className="col-span-4 ledger-pad md:col-span-11 md:col-start-2">
              <FlowDiagram tone="on-cream" />
            </div>
          </div>
        </div>
      </div>

      <PageSection titleId="how-sees-title" title={how.sees.title}>
        <div className={bodyColumnFlush}>
          <OpenBook sees={how.sees} />
        </div>
      </PageSection>

      <PageSection titleId="how-money-title" title={how.money.title} continued>
        <div className={`${bodyColumn} lg:col-span-10 lg:col-start-2`}>
          <MoneyTable money={how.money} labelledBy="how-money-title" />
        </div>
      </PageSection>

      <PageSection titleId="how-start-title" title={how.start.title} surface="cream">
        <div className={bodyColumnFlush}>
          <StartSteps steps={how.start.steps} />
        </div>
      </PageSection>

      <PageSection titleId="how-glossary-title" title={how.glossary.title}>
        <dl className={`${bodyColumn} grid gap-x-[clamp(32px,4vw,64px)] md:grid-cols-2`}>
          {how.glossary.terms.map((term, index) => (
            <div key={term.term} data-rise="" style={riseStyle(index)} className="border-t border-hairline py-6">
              <dt className="text-[1.125rem] font-bold text-fg-strong">{term.term}</dt>
              <dd className="mt-2 max-w-[48ch] text-fg-muted">{term.definition}</dd>
            </div>
          ))}
        </dl>
      </PageSection>

      <FaqSection faq={faq} faqs={faqs} locale={locale} id="faq" showAllLink={false} continued />
      <CtaBand locale={locale} />
      <PageJsonLd routeKey="how-it-works" locale={locale} faqs={faqs} />
    </>
  );
}
