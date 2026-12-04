import { ctaAttributes } from '@/lib/tracking/cta';
import { getSection } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { Button } from './Button';
import { contentHref } from './contentLink';

interface CtaBandProps {
  locale: AppLocale;
  /** Home only: the ledger line ends here, in a rounded elbow pointing at the centre. */
  elbow?: boolean;
  /** Marks the section for the Home background interpolation. */
  homeSection?: boolean;
}

/** The closing band of every page (`home.cta`): the only centred composition of the site. */
export async function CtaBand({ locale, elbow = false, homeSection = false }: CtaBandProps) {
  const [cta, beta] = await Promise.all([
    getSection('home', 'cta', locale),
    getSection('global', 'betaNote', locale),
  ]);
  const href = contentHref(cta.cta);

  return (
    <section
      data-surface="forest"
      data-surface-base={homeSection ? 'forest' : undefined}
      data-home-section={homeSection ? '' : undefined}
      data-defer={homeSection ? '' : undefined}
      aria-labelledby="cta-title"
      className="relative"
    >
      {elbow ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="container-site h-full">
            <div className="grid-site h-full">
              <div className="relative col-end-3 mr-[calc(var(--grid-gap)*-0.5)] md:col-end-7 col-start-1 md:col-start-2">
                <span className="absolute inset-x-0 top-0 h-[calc(clamp(72px,11vw,176px)-40px)] rounded-bl-[var(--ledger-r)] border-b border-l border-hairline" />
                <span
                  data-node="end"
                  className="ledger-node top-[calc(clamp(72px,11vw,176px)-40px)] left-full"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <div className="container-site section-y text-center">
        <h2 id="cta-title" className="mx-auto max-w-[16ch] text-h2 text-fg-strong">
          {cta.title}
        </h2>
        <p className="mx-auto mt-6 max-w-lead text-lead text-fg">{cta.body}</p>
        {href ? (
          <div className="mt-10 flex justify-center">
            <Button href={href} {...ctaAttributes('request_access', 'cta_band')}>
              {cta.cta.label}
            </Button>
          </div>
        ) : null}
        <p className="mt-5 text-base text-fg-muted">{beta.text}</p>
      </div>
    </section>
  );
}
