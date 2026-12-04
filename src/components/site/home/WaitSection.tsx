import type { SectionData } from '@/content/schema/sections';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';

interface WaitSectionProps {
  wait: SectionData<'home', 'wait'>;
  footnote: string;
}

/**
 * "The wait" on cream. The comparison is two ruled rows: a long forest bar that fills as you
 * scroll (the wait is felt while scrolling) and a short teal stroke that completes at once. The
 * bars are illustrative: no scale, no added figures. The server renders them full.
 */
export function WaitSection({ wait, footnote }: WaitSectionProps) {
  const rows = [
    { key: 'traditional', ...wait.compare.traditional },
    { key: 'walle', ...wait.compare.walle },
  ] as const;

  return (
    <section
      data-home-section=""
      data-surface="cream"
      data-surface-base="cream"
      aria-labelledby="home-wait-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site section-y">
        <div className="grid-site gap-y-[clamp(48px,7vw,96px)]">
          <div className="col-span-4 ledger-pad md:col-span-10 lg:col-span-6 md:col-start-2 lg:col-start-2">
            <h2 id="home-wait-title" className="text-h2 text-fg-strong">
              <Lines text={wait.title} />
            </h2>
            <p className="mt-8 max-w-[58ch] text-fg">{wait.body}</p>
          </div>

          <div className="col-span-4 ledger-pad md:col-span-11 lg:col-span-7 lg:pl-0 md:col-start-2 lg:col-start-6">
            <ul>
              {rows.map((row) => (
                <li key={row.key} className="border-t border-hairline pt-5 pb-8">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <span className="font-bold text-fg-strong">{row.label}</span>
                    <span className="tabular text-fg">{row.value}</span>
                  </div>
                  <div aria-hidden="true" className="relative mt-5 h-1">
                    <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-hairline" />
                    {row.key === 'traditional' ? (
                      <span
                        data-wait-bar="slow"
                        className="absolute inset-y-0 left-0 w-full origin-left rounded-pill bg-forest"
                      />
                    ) : (
                      <span
                        data-wait-bar="fast"
                        className="absolute inset-y-0 left-0 w-[7%] min-w-6 origin-left rounded-pill bg-teal"
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="border-t border-hairline pt-5 text-small text-fg-muted">
              <span aria-hidden="true">* </span>
              {footnote}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
