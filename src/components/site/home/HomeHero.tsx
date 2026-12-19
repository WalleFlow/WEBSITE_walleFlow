import { ctaAttributes } from '@/lib/tracking/cta';
import type { SectionData } from '@/content/schema/sections';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { Drop } from '../Drop';
import { WStrokes } from '../graphics/WStrokes';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';
import { Magnetic } from '../Magnetic';
import { MotionControl } from '../MotionControl';
import { SettlementText } from '../SettlementText';
import { SurfaceTile } from '../SurfaceTile';
import { PaymentScene } from '../scene/PaymentScene';
import { longestLine } from './longestLine';

interface HomeHeroProps {
  hero: SectionData<'home', 'hero'>;
  betaNote: string;
}

/**
 * Home hero on cream. The H1 (LCP) is static from the first frame. Beside it (below it on phones)
 * the PaymentScene loops the product story inside a deep tile (it was drawn for the dark surface:
 * docs/02-diseno.md, "Revisión v3"), and on load a drop leaves the bottom of the tile,
 * runs down the fine rule, turns under the hero and lands on the ledger line — all in CSS
 * (hero-scene.css, globals.css), so it plays before hydration and never blocks clicks or
 * scrolling. Reduced motion: the scene shows its final composition, no drop.
 */
export function HomeHero({ hero, betaNote }: HomeHeroProps) {
  const primary = contentHref(hero.primaryCta);
  const secondary = contentHref(hero.secondaryCta);

  return (
    <section
      data-home-section=""
      data-home-hero=""
      data-surface="cream"
      data-surface-base="cream"
      aria-labelledby="home-title"
      className="relative isolate"
    >
      <WStrokes tone="on-cream" align="right" drift />
      <LedgerRail lineClassName="bg-[linear-gradient(to_bottom,transparent_8%,var(--hairline)_42%)]" />
      <div className="container-site">
        <div className="grid-site min-h-svh content-center pt-[clamp(108px,14vh,144px)]">
          <div className="col-span-4 md:col-span-11 md:col-start-2 lg:col-span-6 lg:col-start-2 lg:row-start-1 lg:self-center lg:pb-14">
            <div className="[container-type:inline-size] ledger-pad">
              <h1
                id="home-title"
                className="text-display display-fit text-fg-strong"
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

            <div className="mt-[clamp(24px,3.5vh,40px)] ledger-pad">
              <p className="max-w-lead text-lead text-fg">
                <SettlementText text={hero.lead} />
              </p>
              <div className="mt-[clamp(28px,4vh,40px)] flex flex-col items-start gap-2 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center min-[480px]:gap-x-8">
                {primary ? (
                  <Magnetic className="flex w-full min-[480px]:inline-flex min-[480px]:w-auto">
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
                    variant="tertiary"
                    {...ctaAttributes('see_how_it_works', 'home_hero')}
                  >
                    {hero.secondaryCta.label}
                  </Button>
                ) : null}
              </div>
              <p className="mt-3 text-base text-fg-muted min-[480px]:mt-5">{betaNote}</p>
            </div>
          </div>

          <div className="relative z-10 col-span-4 mt-12 ledger-pad md:col-span-11 md:col-start-2 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mt-0 lg:self-end lg:pl-0">
            <SurfaceTile surface="deep" className="hero-tile max-w-[480px]">
              <PaymentScene
                note={hero.mockup.note}
                concept={hero.mockup.concept}
                amount={hero.mockup.amount}
                payLabel={hero.mockup.payLabel}
              />
              {/* Level with the step indicator, at the right edge of the stage. */}
              <MotionControl className="absolute right-(--tile-pad) bottom-[calc(var(--tile-pad)-6px)]" />
            </SurfaceTile>
          </div>

          {/* The drop's path: from under the scene's tile (at 80% of its width, past the step
              indicator), down, under the hero and into the ledger line. Its first 36px run behind
              the opaque tile, so the drop seems to leave the tile's base. The tile is at most 480px
              wide; from 1024px it sits at the left edge of column 8, so its x is 6 of the 11
              columns of this box plus 80% of the tile. */}
          <div
            aria-hidden="true"
            className="relative col-span-4 h-14 md:col-span-11 md:col-start-2 lg:row-start-2"
          >
            <div className="absolute top-[-36px] bottom-(--ledger-r) left-(--ledger-r) w-[calc(var(--ledger-pad)+min(480px,100%-var(--ledger-pad))*0.8-var(--ledger-r))] lg:w-[calc((100%+var(--grid-gap))*6/11+min(480px,(100%+var(--grid-gap))*5/11-var(--grid-gap))*0.8-var(--ledger-r))]">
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
