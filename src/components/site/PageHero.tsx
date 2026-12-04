import { cn } from '@/lib/cn';
import { LedgerRail } from './LedgerRail';
import { Lines } from './Lines';
import { SettlementText } from './SettlementText';

interface PageHeroProps {
  title: string;
  lead?: string;
  /** Breadcrumbs above the H1 (vertical pages). */
  breadcrumb?: React.ReactNode;
  /** A visual to the right of the text from 1024px (a vertical's mockup). */
  aside?: React.ReactNode;
  /** The node on the ledger line at the height of the H1: hollow, or filled (an entry recorded). */
  node?: 'hollow' | 'filled';
  /** Calls to action and notes under the lead. */
  children?: React.ReactNode;
  /**
   * Title-page header for the overview pages (How it works, Solutions, Security, About): from
   * 768px it takes most of the first screen and its text sits low. Pages whose job starts right
   * under the hero (Contact, Thank you, verticals with their mockup) keep the compact header.
   */
  tall?: boolean;
}

/**
 * Header of an inner page on forest: a fine ledger line on the left with a node at the height of
 * the H1, the page's single H1 and its lead. The H1 is the LCP element and is never animated.
 * `tall` turns it into a title page (presence from space and type, not from decoration).
 */
export function PageHero({ title, lead, breadcrumb, aside, node = 'hollow', children, tall = false }: PageHeroProps) {
  return (
    <header className="relative">
      <LedgerRail lineClassName="bg-[linear-gradient(to_bottom,transparent,var(--hairline)_30%,var(--hairline)_72%,transparent)]" />
      <div className="container-site">
        <div
          className={cn(
            'grid-site gap-y-16 pt-[clamp(136px,18vh,216px)] pb-[clamp(88px,14vh,168px)]',
            tall && 'content-end md:min-h-[min(56svh,620px)] lg:min-h-[min(68svh,700px)]',
          )}
        >
          <div
            className={cn(
              'col-span-4 ledger-pad',
              aside ? 'md:col-span-11 lg:col-span-6' : 'md:col-span-11 lg:col-span-9',
              'md:col-start-2 lg:col-start-2',
            )}
          >
            {breadcrumb}
            <div className="relative">
              <span
                aria-hidden="true"
                data-node="hero"
                data-node-lit={node === 'filled' ? '' : undefined}
                className="ledger-node top-[calc(var(--text-h1)*0.5)] left-[calc(0.5px-var(--ledger-pad))]"
              />
              <h1 className="text-h1 text-fg-strong">
                <Lines text={title} />
              </h1>
            </div>
            {lead ? (
              <p className="mt-[clamp(20px,3vh,32px)] max-w-lead text-lead text-fg">
                <SettlementText text={lead} />
              </p>
            ) : null}
            {children}
          </div>
          {aside ? (
            <div className="col-span-4 ledger-pad md:col-span-8 lg:col-span-5 lg:flex lg:items-end lg:justify-end lg:pl-0 md:col-start-2 lg:col-start-8">
              {aside}
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
