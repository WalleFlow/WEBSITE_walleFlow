import type { SectionData } from '@/content/schema/sections';
import { WaysLinkPiece } from '../graphics/WaysLinkPiece';
import { WaysQrPiece } from '../graphics/WaysQrPiece';
import { WaysStage } from '../graphics/WaysStage';
import { WaysWebPiece } from '../graphics/WaysWebPiece';
import { LedgerRail } from '../LedgerRail';
import { keepOpening, RevealLines } from '../Lines';

interface WaysSectionProps {
  ways: SectionData<'home', 'ways'>;
  amount: string;
}

/**
 * "One checkout, three ways to get paid" on forest; each piece plays in a white tile. Each way is an animated piece: a browser where
 * a cursor presses "Pay", a message thread where the payment link arrives and is tapped, and an
 * invoice QR scanned by a phone. Phones: stacked blocks, piece above text. Desktop: the list on
 * the left advances by itself and one big stage on the right plays the active piece (WaysStage).
 * A double rule closes the ledger before the tracking sentence.
 */
export function WaysSection({ ways, amount }: WaysSectionProps) {
  const piece = {
    web: <WaysWebPiece amount={amount} />,
    link: <WaysLinkPiece amount={amount} />,
    qr: <WaysQrPiece amount={amount} />,
  } as const;

  return (
    <section
      data-home-section=""
      data-defer=""
      data-surface="forest"
      data-surface-base="forest"
      aria-labelledby="home-ways-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site section-y">
        <div className="grid-site gap-y-[clamp(40px,6vw,80px)]">
          <h2
            id="home-ways-title"
            data-rise=""
            data-rise-from="lines"
            className="col-span-4 ledger-pad text-h2 text-fg-strong md:col-span-10 md:col-start-2 lg:col-span-8 lg:col-start-2"
          >
            <RevealLines text={keepOpening(ways.title)} />
          </h2>

          <div className="col-span-4 ledger-pad md:col-span-11 md:col-start-2">
            <WaysStage
              idPrefix="home-ways"
              items={ways.items.map((item) => ({
                key: item.key,
                title: item.title,
                body: item.body,
                piece: piece[item.key],
              }))}
            />
            <p className="mt-[clamp(48px,6vw,80px)] max-w-[40ch] rule-double pt-10 text-lead text-fg-strong">
              {ways.dashboard}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
