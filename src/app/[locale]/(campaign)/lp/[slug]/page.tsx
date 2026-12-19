import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CampaignFooter } from '@/components/campaign/CampaignFooter';
import { CampaignHeader } from '@/components/campaign/CampaignHeader';
import { flatTitle } from '@/components/campaign/flatTitle';
import { LandingFormCard } from '@/components/campaign/LandingFormCard';
import { StickyCta } from '@/components/campaign/StickyCta';
import { getContactFormStrings } from '@/components/forms/getContactFormStrings';
import { externalPath } from '@/components/site/contentLink';
import { FaqList } from '@/components/site/FaqList';
import { Lines } from '@/components/site/Lines';
import { CheckoutSheet } from '@/components/site/mockups/CheckoutSheet';
import { SolutionMockup } from '@/components/site/mockups/SolutionMockup';
import { PageHero } from '@/components/site/PageHero';
import { bodyColumn, PageSection } from '@/components/site/PageSection';
import { RuledRows } from '@/components/site/RuledRows';
import { SkipLink } from '@/components/site/SkipLink';
import type { Faq } from '@/content/schema/faq';
import {
  getFaqs,
  getLandingPage,
  getPageContent,
  getSection,
  getSettings,
  pickHeadline,
} from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { isSolutionSlug, type SolutionSlug } from '@/lib/routes';

interface PageProps {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const FORM_ID = 'lead-form';

/** Settlement-time claims carry the footnote marker (CLAUDE.md rule 4). */
const SETTLEMENT_CLAIM = /minute|minuto/i;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const landing = await getLandingPage(locale, slug);
  if (!landing) return { robots: { index: false, follow: false } };
  const { headline } = pickHeadline(landing, firstParam((await searchParams).v));
  return {
    title: flatTitle(headline),
    description: landing.content.subheadline,
    // Campaign pages stay out of search by default (docs/05); the admin may lift it per landing.
    robots: landing.noindex ? { index: false, follow: false } : { index: true, follow: true },
  };
}

/** Three FAQs: the vertical's first, completed with the Home ones. */
async function landingFaqs(locale: 'en' | 'es', vertical: SolutionSlug | null): Promise<Faq[]> {
  const home = await getFaqs(locale, { scope: 'home' });
  if (!vertical) return home.slice(0, 3);
  const own = await getFaqs(locale, { scope: 'page', page: vertical });
  const keys = new Set(own.map((faq) => faq.translationKey));
  return [...own, ...home.filter((faq) => !keys.has(faq.translationKey))].slice(0, 3);
}

/**
 * Campaign landing `/lp/[slug]` · `/es/lp/[slug]` (docs/05): ad-matched hero (headline variant from
 * `?v=` among the admin's variants) with the short form in view on desktop, three benefits, the
 * three steps, the trust strip, three FAQs and the form again. Rendered per request (the variant
 * comes from the query string); the data reads are cached by tag.
 */
export default async function LandingPage({ params, searchParams }: PageProps) {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  setRequestLocale(locale);

  const landing = await getLandingPage(locale, slug);
  if (!landing) notFound();
  const { headline, variant } = pickHeadline(landing, firstParam((await searchParams).v));
  const vertical = landing.vertical && isSolutionSlug(landing.vertical) ? landing.vertical : null;

  const [
    home,
    verticalMockup,
    aboutHero,
    company,
    footnote,
    footer,
    settings,
    faqs,
    formStrings,
    common,
    footerT,
    t,
  ] = await Promise.all([
    getPageContent('home', locale),
    vertical ? getSection(vertical, 'mockup', locale) : Promise.resolve(null),
    getSection('about', 'hero', locale),
    getSection('about', 'company', locale),
    getSection('global', 'settlementFootnote', locale),
    getPageContent('footer', locale),
    getSettings(),
    landingFaqs(locale, vertical),
    getContactFormStrings(locale),
    getTranslations({ locale, namespace: 'common' }),
    getTranslations({ locale, namespace: 'footer' }),
    getTranslations({ locale, namespace: 'campaign' }),
  ]);

  const { content } = landing;
  const formVariant = landing.formVariant === 'full' ? 'full' : 'short';
  const thankYouHref = externalPath('/thank-you', locale);
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
  const copyright = footer.copyright.template
    .replace('{year}', String(new Date().getFullYear()))
    .replace('{legalName}', settings.legalName);
  const custody = home.custody.points;
  const trust = [
    custody[0],
    custody[2],
    { title: flatTitle(aboutHero.title), body: company.text },
  ].filter((item): item is { title: string; body: string } => Boolean(item?.title && item.body));
  const marker = (text: string) =>
    SETTLEMENT_CLAIM.test(text) ? (
      <sup className="ml-0.5 text-[0.6em]" aria-hidden="true">
        *
      </sup>
    ) : null;

  const formCard = (id: string) => (
    <LandingFormCard
      id={id}
      title={content.ctaLabel}
      strings={formStrings}
      locale={locale}
      variant={formVariant}
      landingSlug={landing.slug}
      thankYouHref={thankYouHref}
      turnstileSiteKey={turnstileSiteKey}
    />
  );

  // The vertical's sample (or the Home checkout sample): decorative, labelled "Sample".
  const visual =
    vertical && verticalMockup ? (
      <SolutionMockup slug={vertical} data={verticalMockup} />
    ) : (
      <CheckoutSheet
        note={home.hero.mockup.note}
        concept={home.hero.mockup.concept}
        amount={home.hero.mockup.amount}
        payLabel={home.hero.mockup.payLabel}
        size="compact"
      />
    );

  return (
    <>
      <SkipLink />
      <div data-surface="cream" className="relative">
        <div className="absolute inset-x-0 top-0 z-10">
          <CampaignHeader
            siteName={common('siteName')}
            logotypeTail={common('logotypeTail')}
            ctaLabel={content.ctaLabel}
            formAnchor={FORM_ID}
          />
        </div>

        <main
          id="main"
          tabIndex={-1}
          className="outline-none"
          data-landing={landing.slug}
          data-variant={variant ?? 'default'}
        >
          {/* Hero: the ad-matched H1 and, from 1024 px, the short form beside it. */}
          <PageHero
            title={headline}
            aside={<div className="w-full lg:max-w-[30rem]">{formCard(FORM_ID)}</div>}
            node="filled"
          >
            <p className="mt-[clamp(20px,3vh,32px)] max-w-lead text-lead text-fg">
              {content.subheadline}
              {marker(content.subheadline)}
            </p>
          </PageHero>

          <PageSection titleId="lp-benefits" surface="forest">
            <div className={`${bodyColumn} lg:col-span-7 lg:col-start-2`}>
              <h2 className="sr-only" id="lp-benefits">
                {t('benefitsLabel')}
              </h2>
              <RuledRows
                headingLevel={3}
                rows={content.benefits.map((benefit) => ({
                  key: benefit.title,
                  title: benefit.title,
                  body: (
                    <>
                      {benefit.body}
                      {marker(benefit.body)}
                    </>
                  ),
                }))}
              />
            </div>
            <div className="hidden lg:col-span-3 lg:col-start-10 lg:flex lg:items-start lg:justify-end">
              {visual}
            </div>
          </PageSection>

          <PageSection titleId="lp-steps" surface="cream" title={<Lines text={home.how.title} />}>
            <div className={`${bodyColumn} lg:col-span-10 lg:col-start-2`}>
              <RuledRows
                headingLevel={3}
                rows={home.how.steps.slice(0, 3).map((step) => ({
                  key: step.title,
                  title: step.title,
                  body: step.body,
                }))}
              />
            </div>
          </PageSection>

          <PageSection titleId="lp-trust" surface="white" className="border-t border-hairline">
            <h2 className="sr-only" id="lp-trust">
              {t('trustLabel')}
            </h2>
            <ul
              className={`${bodyColumn} grid gap-x-(--grid-gap) gap-y-8 lg:col-span-10 lg:col-start-2 lg:grid-cols-3`}
            >
              {trust.map((item) => (
                <li key={item.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="mt-[0.55em] size-2 shrink-0 rounded-full bg-teal"
                  />
                  <div>
                    <h3 className="text-[1.0625rem] font-bold text-fg-strong">{item.title}</h3>
                    <p className="mt-1.5 text-body text-fg">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </PageSection>

          {faqs.length > 0 ? (
            <PageSection titleId="lp-faq" surface="forest" title={<Lines text={home.faq.title} />}>
              <div className={`${bodyColumn} lg:col-span-9 lg:col-start-2`}>
                <FaqList faqs={faqs} locale={locale} name="lp-faq" />
              </div>
            </PageSection>
          ) : null}

          <PageSection titleId="lp-final" surface="cream" title={<Lines text={home.cta.title} />}>
            <p
              className={`${bodyColumn} max-w-lead text-lead text-fg lg:col-span-8 lg:col-start-2`}
            >
              {home.cta.body}
            </p>
            <div className="col-span-4 md:col-span-10 md:col-start-2 md:ledger-pad lg:col-span-6 lg:col-start-2">
              {formCard(`${FORM_ID}-end`)}
            </div>
          </PageSection>
        </main>
      </div>

      <CampaignFooter
        locale={locale}
        copyright={copyright}
        disclosure={footer.disclosure.text}
        footnote={footnote.text}
        labels={{
          nav: t('legalLabel'),
          terms: footerT('terms'),
          privacy: footerT('privacy'),
          cookies: footerT('cookies'),
        }}
      />
      <StickyCta label={content.ctaLabel} formAnchor={FORM_ID} />
    </>
  );
}
