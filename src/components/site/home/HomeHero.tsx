import { ctaAttributes } from '@/lib/tracking/cta';
import type { SectionData } from '@/content/schema/sections';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { Drop } from '../Drop';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';
import { Magnetic } from '../Magnetic';
import { SettlementText } from '../SettlementText';
import { CheckoutSheet } from '../mockups/CheckoutSheet';
import { longestLine } from './longestLine';

interface HomeHeroProps {
  hero: SectionData<'home', 'hero'>;
  betaNote: string;
}

/**
 * Home hero on forest. The H1 (LCP) is static from the first frame. The glass checkout rises, its
 * Pay button presses itself and the drop runs down the fine rule, turns under the hero and lands
 * on the ledger line — all in CSS (globals.css), so it plays before hydration and never blocks
 * clicks or scrolling. Reduced motion: no choreography, no drop.
 */
export function HomeHero({ hero, betaNote }: HomeHeroProps) {
  const primary = contentHref(hero.primaryCta);
  const secondary = contentHref(hero.secondaryCta);

  return (
    <section
      data-home-section=""
      data-surface="forest"
      data-surface-base="forest"
      aria-labelledby="home-title"
      className="relative"
    >
      <LedgerRail lineClassName="bg-[linear-gradient(to_bottom,transparent_8%,var(--hairline)_42%)]" />
      <div className="container-site">
        <div className="grid-site min-h-svh content-center pt-[clamp(108px,14vh,144px)]">
          <div className="col-span-4 ledger-pad [container-type:inline-size] md:col-span-11 md:col-start-2">
            <h1
              id="home-title"
              className="display-fit text-display text-fg-strong"
              style={
                {
                  '--fit-chars': longestLine(hero.title),
                  '--fit-first': (hero.title.split('\n')[0] ?? '').length,
                } as React.CSSProperties
              }
            >
              <Lines text={hero.title} />
            </h1>
          </div>

          <div className="col-span-4 mt-[clamp(24px,3.5vh,40px)] ledger-pad md:col-span-9 lg:col-span-5 md:col-start-2 lg:col-start-2">
            <p className="max-w-lead text-lead text-fg">
              <SettlementText text={hero.lead} />
            </p>
            <div className="mt-[clamp(28px,4vh,40px)] flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center">
              {primary ? (
                <Magnetic className="flex min-[480px]:inline-flex">
                  <Button
                    href={primary}
                    className="w-full min-[480px]:w-auto"
                    {...ctaAttributes('request_access', 'home_hero')}
                  >
                    {hero.primaryCta.label}
                  </Button>
                </Magnetic>
              ) : null}
              {secondary ? (
                <Button
                  href={secondary}
                  variant="secondary"
                  {...ctaAttributes('see_how_it_works', 'home_hero')}
                >
                  {hero.secondaryCta.label}
                </Button>
              ) : null}
            </div>
            <p className="mt-5 text-base text-fg-muted">{betaNote}</p>
          </div>

          <div className="relative z-10 col-span-4 mt-14 ledger-pad md:col-span-11 lg:col-span-5 lg:mt-[clamp(24px,3.5vh,40px)] lg:flex lg:items-end lg:justify-start lg:pl-0 md:col-start-2 lg:col-start-8">
            <CheckoutSheet
              note={hero.mockup.note}
              concept={hero.mockup.concept}
              amount={hero.mockup.amount}
              payLabel={hero.mockup.payLabel}
            />
          </div>

          {/* The drop's path: from the Pay button down, under the hero, into the ledger line. From
              1024px the sheet hangs from the left edge of column 8 (close to the headline block),
              so the Pay button's centre is 6 of the 11 columns of this box plus half the sheet. */}
          <div aria-hidden="true" className="relative col-span-4 h-14 md:col-span-11 md:col-start-2">
            <div className="absolute top-[-54px] bottom-(--ledger-r) left-(--ledger-r) w-[calc(var(--ledger-pad)+min(360px,100%-var(--ledger-pad))/2-var(--ledger-r))] lg:w-[calc((100%+var(--grid-gap))*6/11+180px-var(--ledger-r))]">
              <span className="absolute inset-0 rounded-br-(--ledger-r) border-r border-b border-hairline" />
              <div data-hero-run="">
                <div data-run="fall">
                  <div data-run="c1y">
                    <div data-run="c1x">
                      <div data-run="across">
                        <div data-run="c2x">
                          <div data-run="c2y">
                            <Drop className="top-0 left-full" data-run-drop="" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <span
              data-junction=""
              className="absolute top-8 left-0 size-(--ledger-r) rounded-tl-(--ledger-r) border-t border-l border-hairline"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
