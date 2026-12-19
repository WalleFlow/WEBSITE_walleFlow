import { BadgeCheck, KeyRound, ScrollText, ShieldCheck } from 'lucide-react';
import { ctaAttributes } from '@/lib/tracking/cta';
import type { SectionData } from '@/content/schema/sections';
import { Button } from '../Button';
import { contentHref } from '../contentLink';
import { FlowDiagram } from '../graphics/FlowDiagram';
import { LedgerRail } from '../LedgerRail';
import { RevealLines } from '../Lines';

/** One icon per principle, in content order: no custody, your keys, licensed partners, record. */
const POINT_ICONS = [ShieldCheck, KeyRound, BadgeCheck, ScrollText] as const;

interface CustodySectionProps {
  custody: SectionData<'home', 'custody'>;
}

/**
 * The Statement on white (the v3 inversion of forest-deep), full bleed with 200px of air: "Your money never / sits with us."
 * in display type, revealed line by line behind a mask the first time it enters (HomeMotion). The
 * body is followed by the flow diagram (where the money goes, with Walle beside the flow), then
 * the four principles as a 2 × 2 of ruled entries with an icon each, never cards.
 */
export function CustodySection({ custody }: CustodySectionProps) {
  const link = contentHref(custody.link);

  return (
    <section
      data-home-section=""
      data-defer=""
      data-surface="white"
      data-surface-base="white"
      aria-labelledby="home-custody-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site py-[clamp(96px,14vw,200px)]">
        <div className="grid-site gap-y-[clamp(48px,6vw,80px)]">
          <h2
            id="home-custody-title"
            data-reveal=""
            className="col-span-4 ledger-pad text-[clamp(3rem,9vw,9rem)] leading-[0.94] font-black tracking-[-0.04em] text-fg-strong md:col-span-11 md:col-start-2"
          >
            <RevealLines text={custody.title} />
          </h2>

          <p className="col-span-4 max-w-lead ledger-pad text-lead text-fg md:col-span-9 lg:col-span-6 md:col-start-2 lg:col-start-2">
            {custody.body}
          </p>

          <div
            data-rise=""
            data-rise-from="scale"
            className="col-span-4 ledger-pad md:col-span-11 lg:col-span-10 md:col-start-2 lg:col-start-2"
          >
            <FlowDiagram tone="on-cream" />
          </div>

          <div className="col-span-4 ledger-pad md:col-span-11 lg:col-span-10 md:col-start-2 lg:col-start-2">
            <ul className="grid gap-x-[clamp(32px,4vw,64px)] gap-y-10 md:grid-cols-2">
              {custody.points.map((point, index) => {
                const Icon = POINT_ICONS[index % POINT_ICONS.length] ?? ShieldCheck;
                return (
                  <li
                    key={point.title}
                    data-rise=""
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 border-t border-hairline pt-6"
                    style={{ '--rise-i': index } as React.CSSProperties}
                  >
                    <Icon aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-7 text-ring" />
                    <div>
                      <h3 className="text-[1.25rem] leading-snug font-bold text-fg-strong">{point.title}</h3>
                      <p className="mt-2 max-w-[44ch] text-fg">{point.body}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
            {link ? (
              <div className="mt-12">
                <Button
                  href={link}
                  variant="tertiary"
                  {...ctaAttributes('how_we_protect_you', 'home_custody')}
                >
                  {custody.link.label}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
