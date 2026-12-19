import { ctaAttributes } from '@/lib/tracking/cta';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { Button } from '@/components/site/Button';
import { contentHref } from '@/components/site/contentLink';
import { CtaBand } from '@/components/site/CtaBand';
import { LinkedText } from '@/components/site/LinkedText';
import { SecurityGraphic } from '@/components/site/graphics/SecurityGraphic';
import { RevealLines } from '@/components/site/Lines';
import { PageHero } from '@/components/site/PageHero';
import { bodyColumn } from '@/components/site/PageSection';
import { RuledRows } from '@/components/site/RuledRows';
import { getPageContent } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'security');
}

const mailLink =
  'font-bold text-fg-strong underline decoration-current/40 underline-offset-[0.2em] transition-[text-decoration-color] hover:decoration-current';

/**
 * Security: the non-custody point as a reduced Statement on white, then the rest as ruled
 * two-column rows. Real links to the Acceptable use policy and to the security mailbox.
 */
export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const security = await getPageContent('security', locale);
  const [custody, ...rest] = security.points.items;
  const statement = custody?.key === 'custody' ? custody : null;
  const rows = statement ? rest : security.points.items;

  return (
    <>
      <PageHero
        title={security.hero.title}
        lead={security.hero.lead}
        graphic={<SecurityGraphic />}
        tall
      />

      {statement ? (
        <section data-surface="white" aria-labelledby="security-custody-title" className="relative border-t border-hairline">
          <div className="container-site py-[clamp(88px,12vw,168px)]">
            <div className="grid-site gap-y-8">
              <h2
                id="security-custody-title"
                data-rise=""
                data-rise-from="lines"
                className="col-span-4 text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98] font-black tracking-[-0.035em] text-fg-strong ledger-pad md:col-span-10 md:col-start-2"
              >
                <RevealLines text={statement.title} />
              </h2>
              <p
                data-rise=""
                style={{ '--rise-i': 2 } as React.CSSProperties}
                className="col-span-4 max-w-lead text-lead text-fg ledger-pad md:col-span-8 lg:col-span-6 md:col-start-2 lg:col-start-2">
                {statement.body}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section data-surface="forest" className="relative">
        <div className="container-site section-y">
          <div className="grid-site">
            <div className={`${bodyColumn} lg:col-span-10 lg:col-start-2`}>
              <RuledRows
                rows={rows.map((item) => {
                  const href = item.link ? contentHref(item.link) : null;
                  return {
                    key: item.key,
                    title: item.title,
                    body: <LinkedText text={item.body} linkClassName={mailLink} />,
                    extra:
                      href && item.link ? (
                        <div className="mt-4">
                          <Button
                            href={href}
                            variant="tertiary"
                            size="md"
                            {...ctaAttributes('acceptable_use', 'security')}
                          >
                            {item.link.label}
                          </Button>
                        </div>
                      ) : null,
                  };
                })}
              />
            </div>
          </div>
        </div>
      </section>

      <CtaBand locale={locale} />
      <PageJsonLd routeKey="security" locale={locale} />
    </>
  );
}
