import { ctaAttributes } from '@/lib/tracking/cta';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Button } from '@/components/site/Button';
import { contentHref } from '@/components/site/contentLink';
import { CtaBand } from '@/components/site/CtaBand';
import { FaqSection } from '@/components/site/home/FaqSection';
import { VerticalsGraphic } from '@/components/site/graphics/VerticalsGraphic';
import { SolutionMockup } from '@/components/site/mockups/SolutionMockup';
import { PageHero } from '@/components/site/PageHero';
import { bodyColumn } from '@/components/site/PageSection';
import { RuledRows } from '@/components/site/RuledRows';
import { SettlementFootnote, hasSettlementClaim } from '@/components/site/SettlementText';
import { TrackViewSolution } from '@/components/tracking/TrackViewSolution';
import { getFaqs, getPageContent, getSection } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { routing } from '@/lib/i18n/routing';
import { isSolutionSlug, solutionSlugs } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => solutionSlugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  if (!isSolutionSlug(slug)) notFound();
  return pageMetadata(locale, slug);
}

/** A vertical: breadcrumbs, H1 and its mockup, three uses as ruled rows, three FAQs, the CTA band. */
export default async function Page({ params }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  if (!isSolutionSlug(slug)) notFound();
  setRequestLocale(locale);

  const [page, footnote, home, solutionsHero, faq, faqs, t] = await Promise.all([
    getPageContent(slug, locale),
    getSection('global', 'settlementFootnote', locale),
    getSection('home', 'hero', locale),
    getSection('solutions', 'hero', locale),
    getSection('home', 'faq', locale),
    getFaqs(locale, { scope: 'page', page: slug }),
    getTranslations({ locale, namespace: 'pages' }),
  ]);
  const solutions = await getSection('home', 'solutions', locale);
  const name = solutions.items.find((item) => item.route === slug)?.title.replace(/\.$/, '') ?? '';
  const cta = contentHref(home.primaryCta);

  return (
    <>
      <PageHero
        title={page.hero.title}
        lead={page.hero.lead}
        breadcrumb={
          <Breadcrumbs
            label={t('breadcrumb')}
            parent={{ href: '/solutions', label: solutionsHero.title }}
            current={name}
          />
        }
        aside={
          <div className="relative w-full max-w-[460px] pt-[clamp(160px,44vw,230px)] lg:ml-auto">
            <VerticalsGraphic
              active={slug}
              className="absolute top-0 left-0 w-[min(70%,300px)] max-w-none"
            />
            <SolutionMockup slug={slug} data={page.mockup} className="relative ml-auto" />
          </div>
        }
      >
        {cta ? (
          <div className="mt-[clamp(28px,4vh,40px)]">
            <Button href={cta} {...ctaAttributes('request_access', 'solution_hero')}>
              {home.primaryCta.label}
            </Button>
          </div>
        ) : null}
      </PageHero>

      <section data-surface="forest" aria-label={name} className="relative">
        <div className="container-site section-y">
          <div className="grid-site">
            <div className={`${bodyColumn} lg:col-span-10 lg:col-start-2`}>
              <RuledRows
                rows={page.uses.items.map((item) => ({
                  key: item.title,
                  title: item.title,
                  body: item.body,
                }))}
              />
              {hasSettlementClaim(page.hero.lead) ? (
                <SettlementFootnote text={footnote.text} className="mt-[clamp(32px,4vw,48px)]" />
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <FaqSection faq={faq} faqs={faqs.slice(0, 3)} locale={locale} id="faq" continued />
      <CtaBand locale={locale} />
      <TrackViewSolution vertical={slug} />
      <PageJsonLd routeKey={slug} locale={locale} faqs={faqs.slice(0, 3)} name={name} />
    </>
  );
}
