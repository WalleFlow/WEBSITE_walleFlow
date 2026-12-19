import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { CtaBand } from '@/components/site/CtaBand';
import { AboutGraphic } from '@/components/site/graphics/AboutGraphic';
import { PageHero } from '@/components/site/PageHero';
import { bodyColumn, PageSection, riseStyle } from '@/components/site/PageSection';
import { getPageContent, getSettings } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'about');
}

/**
 * About: the mission as a large light quote, three beliefs as bold ruled lines, and the entity
 * sheet for KYB reviewers (exact legal name from settings). The team section stays off unless the
 * `teamSection` setting is on.
 */
export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const [about, settings, t] = await Promise.all([
    getPageContent('about', locale),
    getSettings(),
    getTranslations({ locale, namespace: 'pages' }),
  ]);
  const team = settings.features.teamSection ? about.team.members : [];

  const facts = [
    { label: t('legalNameLabel'), value: settings.legalName },
    { label: t('entityTypeLabel'), value: t('entityTypeValue') },
    ...(settings.address.text ? [{ label: t('headquartersLabel'), value: settings.address.text }] : []),
  ];

  return (
    <>
      <PageHero title={about.hero.title} lead={about.hero.lead} graphic={<AboutGraphic />} tall />

      <section data-surface="forest" className="relative">
        <div className="container-site section-y">
          <div className="grid-site gap-y-[clamp(72px,9vw,128px)]">
            <p
              data-rise=""
              className="col-span-4 max-w-[28ch] text-[clamp(1.75rem,3vw,3rem)] leading-[1.2] font-light tracking-[-0.015em] text-fg-strong ledger-pad md:col-span-11 lg:col-span-9 md:col-start-2 lg:col-start-2">
              {about.mission.text}
            </p>
            <ul className={`${bodyColumn} lg:col-span-10 lg:col-start-2 [&>li:last-child]:border-b`}>
              {about.beliefs.items.map((belief, index) => (
                <li
                  key={belief.title}
                  data-rise=""
                  style={riseStyle(index)}
                  className="grid gap-x-[clamp(32px,4vw,64px)] gap-y-3 border-t border-hairline py-[clamp(28px,3.5vw,44px)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-baseline"
                >
                  <p className="text-[clamp(1.5rem,1.4vw+1rem,2.25rem)] leading-[1.15] font-black tracking-[-0.02em] text-fg-strong">
                    {belief.title}
                  </p>
                  {belief.body ? <p className="max-w-[44ch] text-fg-muted">{belief.body}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <PageSection titleId="about-company-title" title={t('companyTitle')} continued>
        <div className={`${bodyColumn} lg:col-span-10 lg:col-start-2`}>
          <p data-rise="" className="max-w-[60ch] text-lead text-fg">
            {about.company.text}
          </p>
          <dl data-rise="" style={riseStyle(1)} className="mt-[clamp(40px,5vw,64px)] border-b border-hairline">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="grid gap-x-[clamp(32px,4vw,64px)] gap-y-1 border-t border-hairline py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              >
                <dt className="text-fg-muted">{fact.label}</dt>
                <dd className="font-bold text-fg-strong">{fact.value}</dd>
              </div>
            ))}
            <div className="grid gap-x-[clamp(32px,4vw,64px)] gap-y-1 border-t border-hairline py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <dt className="text-fg-muted">{t('contactLabel')}</dt>
              <dd>
                <a
                  href={`mailto:${settings.emails.general}`}
                  className="font-bold text-fg-strong underline decoration-current/40 underline-offset-[0.2em] transition-[text-decoration-color] hover:decoration-current"
                >
                  {settings.emails.general}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </PageSection>

      {team.length > 0 ? (
        <PageSection titleId="about-team-title" title={t('teamTitle')} continued>
          <ul className={`${bodyColumn} grid gap-x-[clamp(32px,4vw,64px)] md:grid-cols-3`}>
            {team.map((member) => (
              <li key={member.name} className="border-t border-hairline py-6">
                <p className="text-[1.125rem] font-bold text-fg-strong">{member.name}</p>
                {member.role ? <p className="mt-1 text-fg-muted">{member.role}</p> : null}
              </li>
            ))}
          </ul>
        </PageSection>
      ) : null}

      <CtaBand locale={locale} />
      <PageJsonLd routeKey="about" locale={locale} />
    </>
  );
}
