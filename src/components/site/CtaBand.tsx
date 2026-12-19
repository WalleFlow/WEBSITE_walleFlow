import { ctaAttributes } from '@/lib/tracking/cta';
import { getSection } from '@/lib/content';
import type { AppLocale } from '@/lib/i18n/routing';
import { Button } from './Button';
import { contentHref } from './contentLink';
import { Currents } from './graphics/Currents';
import { WAssemble } from './graphics/WAssemble';

/** Currents converging on the button (viewBox centre = button centre), wide screens. */
const WIDE_CURRENTS = [
  'M-20 34 C 300 34 470 146 672 148',
  'M-20 186 C 250 200 440 152 672 150',
  'M-20 286 C 300 286 470 154 672 152',
  'M1620 34 C 1300 34 1130 146 928 148',
  'M1620 118 C 1350 100 1160 148 928 150',
  'M1620 286 C 1300 286 1130 154 928 152',
] as const;

/** Phones: a tighter fan that stays on the button's row, clear of the copy. */
const NARROW_CURRENTS = [
  'M-10 128 C 30 128 50 148 78 149',
  'M-10 172 C 30 172 50 152 78 151',
  'M410 128 C 370 128 350 148 322 149',
  'M410 172 C 370 172 350 152 322 151',
] as const;

interface CtaBandProps {
  locale: AppLocale;
  /** Home only: the ledger line ends here, in a rounded elbow pointing at the centre. */
  elbow?: boolean;
  /** Marks the section for the Home background interpolation. */
  homeSection?: boolean;
}

/**
 * The closing band of every page (`home.cta`), on cream since the v3 inversion (docs/02-diseno.md):
 * the only centred composition of the site. Behind the copy the "W" assembles stroke by stroke in
 * forest at ~5%; 1px currents converge on the button with teal drops.
 */
export async function CtaBand({ locale, elbow = false, homeSection = false }: CtaBandProps) {
  const [cta, beta] = await Promise.all([
    getSection('home', 'cta', locale),
    getSection('global', 'betaNote', locale),
  ]);
  const href = contentHref(cta.cta);

  return (
    <section
      data-surface="cream"
      data-surface-base={homeSection ? 'cream' : undefined}
      data-home-section={homeSection ? '' : undefined}
      data-defer={homeSection ? '' : undefined}
      aria-labelledby="cta-title"
      className="relative isolate overflow-clip"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-1 grid place-items-center">
        <WAssemble className="w-[min(108vw,860px)] text-forest/[0.055]" />
      </div>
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
        <h2 id="cta-title" data-rise="" className="mx-auto max-w-[16ch] text-h2 text-fg-strong">
          {cta.title}
        </h2>
        <p
          data-rise=""
          style={{ '--rise-i': 1 } as React.CSSProperties}
          className="mx-auto mt-6 max-w-lead text-lead text-fg"
        >
          {cta.body}
        </p>
        {href ? (
          <div className="relative isolate mt-10 flex justify-center">
            <div aria-hidden="true" className="cta-currents">
              <Currents tone="on-cream" viewBox="0 0 400 300" paths={NARROW_CURRENTS} className="size-full md:hidden" />
              <Currents tone="on-cream" viewBox="0 0 1600 300" paths={WIDE_CURRENTS} className="hidden size-full md:block" />
            </div>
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
