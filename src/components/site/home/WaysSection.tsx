import type { SectionData } from '@/content/schema/sections';
import { cn } from '@/lib/cn';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';
import { BrowserFrame } from '../mockups/BrowserFrame';
import { InvoiceCorner } from '../mockups/InvoiceCorner';
import { MessageBubble } from '../mockups/MessageBubble';

interface WaysSectionProps {
  ways: SectionData<'home', 'ways'>;
  amount: string;
}

/**
 * "One checkout, three ways to get paid" on cream: the H2 holds the left, three ruled ledger
 * entries on the right, each with its own visual at its own size (a browser window, a message,
 * an invoice corner). A double rule closes the ledger before the tracking sentence.
 */
export function WaysSection({ ways, amount }: WaysSectionProps) {
  const visual = {
    web: <BrowserFrame amount={amount} />,
    link: <MessageBubble />,
    qr: <InvoiceCorner />,
  } as const;

  return (
    <section
      data-home-section=""
      data-defer=""
      data-surface="cream"
      data-surface-base="cream"
      aria-labelledby="home-ways-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site section-y">
        <div className="grid-site gap-y-14">
          <div className="col-span-4 ledger-pad md:col-span-10 lg:col-span-5 md:col-start-2 lg:col-start-2">
            <h2 id="home-ways-title" className="text-h2 text-fg-strong lg:sticky lg:top-32">
              <Lines text={ways.title} />
            </h2>
          </div>

          <div className="col-span-4 ledger-pad md:col-span-11 lg:col-span-6 lg:pl-0 md:col-start-2 lg:col-start-7">
            <ul>
              {ways.items.map((item, index) => (
                <li
                  key={item.key}
                  className={cn(
                    'grid gap-8 border-t border-hairline py-10 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-10',
                    index === 0 && 'pt-8',
                  )}
                >
                  <div>
                    <h3 className="text-h3 text-fg-strong">{item.title}</h3>
                    <p className="mt-3 max-w-[38ch] text-fg-muted">{item.body}</p>
                  </div>
                  <div className={cn('flex sm:justify-end', item.key === 'qr' && 'sm:pt-2', item.key === 'link' && 'sm:pt-4')}>
                    {visual[item.key]}
                  </div>
                </li>
              ))}
            </ul>
            <p className="rule-double max-w-[40ch] pt-10 text-lead text-fg-strong">{ways.dashboard}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
