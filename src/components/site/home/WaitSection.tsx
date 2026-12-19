import type { SectionData } from '@/content/schema/sections';
import { WaitRace } from '../graphics/WaitRace';
import { LedgerRail } from '../LedgerRail';
import { keepOpening, RevealLines } from '../Lines';

interface WaitSectionProps {
  wait: SectionData<'home', 'wait'>;
  footnote: string;
}

/**
 * "The wait" on forest: the headline and the body on the left, then "the race" (WaitRace), two
 * lanes that replay the difference between a traditional settlement and Walle while in view.
 */
export function WaitSection({ wait, footnote }: WaitSectionProps) {
  return (
    <section
      data-home-section=""
      data-surface="forest"
      data-surface-base="forest"
      aria-labelledby="home-wait-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site section-y">
        <div className="grid-site gap-y-[clamp(40px,7vw,96px)]">
          <div className="col-span-4 ledger-pad md:col-span-10 md:col-start-2 lg:col-span-6 lg:col-start-2">
            <h2
              id="home-wait-title"
              data-rise=""
              data-rise-from="lines"
              className="text-h2 text-fg-strong"
            >
              <RevealLines text={keepOpening(wait.title)} />
            </h2>
            <p className="mt-6 max-w-[58ch] text-fg md:mt-8">{wait.body}</p>
          </div>

          <WaitRace
            traditional={wait.compare.traditional}
            walle={wait.compare.walle}
            footnote={footnote}
            tone="on-forest"
            className="col-span-4 ledger-pad md:col-span-11 md:col-start-2 lg:col-span-7 lg:col-start-6 lg:pl-0"
          />
        </div>
      </div>
    </section>
  );
}
