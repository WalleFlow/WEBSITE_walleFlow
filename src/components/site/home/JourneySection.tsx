import { ctaAttributes } from '@/lib/tracking/cta';
import type { SectionData } from '@/content/schema/sections';
import { cn } from '@/lib/cn';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { Drop } from '../Drop';
import { LedgerRail } from '../LedgerRail';
import { keepOpening, RevealLines } from '../Lines';
import { CheckoutSheet } from '../mockups/CheckoutSheet';
import { LedgerRecord } from '../mockups/LedgerRecord';
import { WalletCard } from '../mockups/WalletCard';
import { SurfaceTile } from '../SurfaceTile';
import { NODE_KEYS, STEP_NODE } from './journey';

interface JourneySectionProps {
  how: SectionData<'home', 'how'>;
  mockup: SectionData<'home', 'hero'>['mockup'];
}

// Literal class names (Tailwind scans source text).
const textRow = ['lg:row-start-1', 'lg:row-start-2', 'lg:row-start-3'] as const;
const stageRow = [
  'lg:row-start-1 pinned:row-start-1 pinned:row-span-3',
  'lg:row-start-2 pinned:row-start-1 pinned:row-span-3',
  'lg:row-start-3 pinned:row-start-1 pinned:row-span-3',
] as const;

/** Default node heights in the pinned panel (HomeMotion re-measures them on the eyebrows). */
const DEFAULT_NODE_TOP = ['20%', '45%', '57%', '70%'] as const;

/**
 * "From card to wallet, in three steps": the memorable piece. On wide, tall screens with motion
 * the panel pins (sticky, 100vh inside ~320vh) and the drop advances node by node — Tap,
 * Approved, Converted, Settled — while the stage on the right changes: checkout, payment record,
 * wallet. At Settled the drop turns gold, the wallet flashes once and its balance counts up.
 * Elsewhere (phones, tablets, reduced motion) the steps are a simple vertical sequence with the
 * node of each step on the ledger line and its visual under or beside it.
 *
 * The section is cream; the visuals were drawn for the dark surface, so they live in deep tiles
 * (docs/02-diseno.md, "Revisión v3"): one per visual in the sequence, and one shared stage tile
 * behind the three visuals while pinned (their own tiles turn transparent, home-graphics.css).
 */
export function JourneySection({ how, mockup }: JourneySectionProps) {
  const link = contentHref(how.link);
  const visuals = [
    <CheckoutSheet
      key="checkout"
      size="compact"
      note={mockup.note}
      concept={mockup.concept}
      amount={mockup.amount}
      payLabel={mockup.payLabel}
    />,
    <LedgerRecord key="record" nodes={how.nodes} />,
    <WalletCard key="wallet" settledLabel={how.nodes[3] ?? ''} />,
  ];

  return (
    <section
      data-home-section=""
      data-surface="cream"
      data-surface-base="cream"
      aria-labelledby="home-how-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site pt-[clamp(72px,11vw,176px)]">
        <div className="grid-site">
          <h2
            id="home-how-title"
            data-rise=""
            data-rise-from="lines"
            className="col-span-4 ledger-pad text-h2 text-fg-strong md:col-span-10 md:col-start-2"
          >
            <RevealLines text={keepOpening(how.title)} />
          </h2>
        </div>
      </div>

      <div data-journey-pin="" className="relative mt-[clamp(56px,8vw,112px)] pinned:mt-0 pinned:h-[320vh]">
        <div data-journey-panel="" className="relative pinned:sticky pinned:top-0 pinned:h-screen">
          {/* Pinned only: the four nodes, the teal trail and the drop, on the ledger line. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden pinned:block">
            <div className="container-site h-full">
              <div className="grid-site h-full">
                <div className="relative col-start-2">
                  <span
                    data-panel-trail=""
                    className="absolute top-0 left-[-0.5px] h-full w-0.5 origin-top bg-teal [transform:scaleY(0)]"
                  />
                  {NODE_KEYS.map((key, index) => (
                    <span
                      key={key}
                      data-node={key}
                      data-panel-node={index}
                      className="ledger-node left-[0.5px]"
                      style={{ top: DEFAULT_NODE_TOP[index] }}
                    />
                  ))}
                  <span data-panel-drop="" className="absolute top-0 left-[0.5px] block">
                    <Drop />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Pinned only: the deep stage tile behind the three visuals (same cell as the stage). */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden pinned:block">
            <div className="container-site h-full">
              <div className="grid-site h-full pt-[18vh] pb-[8vh]">
                <SurfaceTile surface="deep" className="col-span-5 col-start-8 h-full">
                  {null}
                </SurfaceTile>
              </div>
            </div>
          </div>

          <div className="relative container-site h-full">
            <ol className="grid-site gap-y-[clamp(40px,6vw,72px)] lg:gap-y-[clamp(72px,9vw,128px)] pinned:h-full pinned:grid-rows-[repeat(3,auto)] pinned:content-between pinned:gap-y-0 pinned:pt-[18vh] pinned:pb-[8vh]">
              {how.steps.map((step, index) => {
                const nodeKey = STEP_NODE[index] ?? 'tap';
                const nodeLabel = how.nodes[NODE_KEYS.indexOf(nodeKey)] ?? '';
                return (
                  <li key={step.title} className="contents">
                    <div
                      data-step-item={index + 1}
                      className={cn(
                        'relative col-span-4 ledger-pad md:col-span-9 lg:col-span-5 md:col-start-2 lg:col-start-2',
                        textRow[index],
                      )}
                    >
                      <span
                        aria-hidden="true"
                        data-node={nodeKey}
                        data-step-node={index + 1}
                        className="ledger-node top-3 left-[0.5px] pinned:hidden"
                      />
                      <p data-step-eyebrow="" className="flex h-6 items-center gap-3 text-[0.9375rem] font-bold">
                        <span className="step-number">{index + 1}</span>
                        <span className="text-fg">{nodeLabel}</span>
                      </p>
                      <h3 className="mt-3 text-h3 text-fg-strong">{step.title}</h3>
                      <p className="mt-3 max-w-[46ch] text-fg">{step.body}</p>
                    </div>
                    {/* Below 1024px the three visuals share one width (≤ 380px), so the column reads as one. */}
                    <div
                      data-stage={index + 1}
                      className={cn(
                        'col-span-4 -mt-[clamp(8px,2vw,24px)] flex ledger-pad md:col-span-9 lg:col-span-5 lg:mt-0 lg:items-center lg:pl-0 md:col-start-2 lg:col-start-8',
                        stageRow[index],
                      )}
                    >
                      <SurfaceTile surface="deep" className="journey-tile max-lg:*:max-w-95">
                        {visuals[index]}
                      </SurfaceTile>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      <div className="container-site pt-[clamp(56px,8vw,112px)] pb-[clamp(72px,11vw,176px)] pinned:pt-[3vh]">
        <div className="grid-site">
          <div className="col-span-4 ledger-pad md:col-span-9 lg:col-span-6 md:col-start-2 lg:col-start-2">
            <p className="max-w-[60ch] text-small text-fg">{how.definition}</p>
            {link ? (
              <div className="mt-4">
                <Button
                  href={link}
                  variant="tertiary"
                  size="md"
                  {...ctaAttributes('see_full_process', 'home_journey')}
                >
                  {how.link.label}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
