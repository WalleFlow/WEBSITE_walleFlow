import { ctaAttributes } from '@/lib/tracking/cta';
import type { Faq } from '@/content/schema/faq';
import type { SectionData } from '@/content/schema/sections';
import type { AppLocale } from '@/lib/i18n/routing';
import { cn } from '@/lib/cn';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { FaqList } from '../FaqList';
import { LedgerRail } from '../LedgerRail';
import { keepOpening, RevealLines } from '../Lines';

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
  /** Follows a section of the same surface: no top padding. */
  continued?: boolean;
  /** Surface of the section. Forest since the v3 inversion (docs/02-diseno.md); was cream. */
  surface?: 'forest' | 'cream';
}

/** FAQ on forest (cream before the v3 inversion): H2 and "All questions" on the left (2–5), the accordion on the right (6–12). */
export function FaqSection({
  faq,
  faqs,
  locale,
  home = false,
  id,
  showAllLink = true,
  continued = false,
  surface = 'forest',
}: FaqSectionProps) {
  if (faqs.length === 0) return null;
  const all = showAllLink ? contentHref(faq.allLink) : null;
  const titleId = `${id ?? 'home'}-faq-title`;
  // Text steps off the ledger line at every width (on inner pages, the edge of their hero).
  const pad = 'ledger-pad';

  return (
    <section
      id={id}
      data-home-section={home ? '' : undefined}
      data-defer={home ? '' : undefined}
      data-surface={surface}
      data-surface-base={home ? surface : undefined}
      aria-labelledby={titleId}
      className="relative"
    >
      {home ? <LedgerRail /> : null}
      <div className={cn('container-site section-y', continued && 'pt-0!')}>
        <div className="grid-site gap-y-12">
          <div className={cn('col-span-4 md:col-span-10 lg:col-span-4 md:col-start-2 lg:col-start-2', pad)}>
            <h2 id={titleId} data-rise="" data-rise-from="lines" className="text-h2 text-fg-strong">
              <RevealLines text={keepOpening(faq.title)} />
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
