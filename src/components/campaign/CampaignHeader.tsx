import { LogoMark } from '@/components/site/LogoMark';
import { ctaAttributes } from '@/lib/tracking/cta';

interface CampaignHeaderProps {
  siteName: string;
  logotype: string;
  ctaLabel: string;
  /** In-page anchor of the first form. */
  formAnchor: string;
}

/**
 * Minimal landing header (docs/05): the logotype and one CTA that scrolls to the form. No menu and
 * no outbound link: the page has a single goal.
 */
export function CampaignHeader({ siteName, logotype, ctaLabel, formAnchor }: CampaignHeaderProps) {
  return (
    <header className="container-site flex items-center justify-between gap-4 pt-5 md:pt-7">
      <p className="inline-flex min-h-11 items-center gap-[0.32em] text-[1.75rem] text-fg-strong">
        <LogoMark className="h-[0.7em] w-auto shrink-0 translate-y-[0.03em]" />
        <span aria-hidden="true" translate="no" className="logotype">
          {logotype}
        </span>
        <span className="sr-only">{siteName}</span>
      </p>
      <a
        href={`#${formAnchor}`}
        {...ctaAttributes('lp-request', 'lp-header')}
        className="hidden h-11 items-center rounded-pill bg-(--btn-primary-bg) px-5 text-ui font-bold text-(--btn-primary-fg) shadow-[inset_0_1px_0_rgb(255_255_255/0.28)] transition-[scale,filter] duration-(--duration-spring-ui) ease-(--ease-spring-ui) hover:brightness-[1.06] active:scale-97 sm:inline-flex"
      >
        {ctaLabel}
      </a>
    </header>
  );
}
