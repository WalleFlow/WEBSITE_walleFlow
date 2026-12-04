import { ctaAttributes } from '@/lib/tracking/cta';
import type { Faq } from '@/content/schema/faq';
import type { SectionData } from '@/content/schema/sections';
import type { AppLocale } from '@/lib/i18n/routing';
import { cn } from '@/lib/cn';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { FaqList } from '../FaqList';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';

interface FaqSectionProps {
  faq: SectionData<'home', 'faq'>;
  faqs: readonly Faq[];
  locale: AppLocale;
  /** Home: marks the section for the background interpolation and draws the ledger line. */
  home?: boolean;
  /** Anchor of the section (How it works: "faq"). */
  id?: string;
  /** Show the "All questions" link (not on the page it points to). */
  showAllLink?: boolean;
  /** Follows a cream section: no top padding. */
  continued?: boolean;
}

/** FAQ on cream: H2 and "All questions" on the left (2–5), the accordion on the right (6–12). */
export function FaqSection({
  faq,
  faqs,
  locale,
  home = false,
  id,
  showAllLink = true,
  continued = false,
}: FaqSectionProps) {
  if (faqs.length === 0) return null;
  const all = showAllLink ? contentHref(faq.allLink) : null;
  const titleId = `${id ?? 'home'}-faq-title`;
  // On the Home the ledger line runs through every section (also on phones); elsewhere the text
  // only steps off the line from 768px up, like the other body columns.
  const pad = home ? 'ledger-pad' : 'md:ledger-pad';

  return (
    <section
      id={id}
      data-home-section={home ? '' : undefined}
      data-defer={home ? '' : undefined}
      data-surface="cream"
      data-surface-base={home ? 'cream' : undefined}
      aria-labelledby={titleId}
      className="relative"
    >
      {home ? <LedgerRail /> : null}
      <div className={cn('container-site section-y', continued && 'pt-0!')}>
        <div className="grid-site gap-y-12">
          <div className={cn('col-span-4 md:col-span-10 lg:col-span-4 md:col-start-2 lg:col-start-2', pad)}>
            <h2 id={titleId} className="text-h2 text-fg-strong">
              <Lines text={faq.title} />
            </h2>
            {all ? (
              <div className="mt-6">
                <Button
                  href={all}
                  variant="tertiary"
                  size="md"
                  {...ctaAttributes('all_questions', 'faq')}
                >
                  {faq.allLink.label}
                </Button>
              </div>
            ) : null}
          </div>
          <FaqList
            faqs={faqs}
            locale={locale}
            name={`${id ?? 'home'}-faq`}
            className={cn('col-span-4 md:col-span-11 lg:col-span-7 md:col-start-2 lg:col-start-6', pad, 'lg:pl-0')}
          />
        </div>
      </div>
    </section>
  );
}
