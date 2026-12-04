import type { SectionData } from '@/content/schema/sections';
import { LedgerRail } from '../LedgerRail';
import { Lines } from '../Lines';
import type { SolutionMockupData } from '../mockups/SolutionMockup';
import { SolutionPanel } from '../SolutionPanel';

interface SolutionsSectionProps {
  solutions: SectionData<'home', 'solutions'>;
  mockups: Record<SectionData<'home', 'solutions'>['items'][number]['route'], SolutionMockupData>;
}

/** Three SolutionPanels, staggered (2–10, 4–12, 2–10) and alternating white / forest / white. */
export function SolutionsSection({ solutions, mockups }: SolutionsSectionProps) {
  return (
    <section
      data-home-section=""
      data-defer=""
      data-surface="cream"
      data-surface-base="cream"
      aria-labelledby="home-solutions-title"
      className="relative"
    >
      <LedgerRail />
      <div className="container-site section-y">
        <div className="grid-site gap-y-[clamp(72px,9vw,128px)]">
          <h2
            id="home-solutions-title"
            className="col-span-4 ledger-pad text-h2 text-fg-strong md:col-span-10 md:col-start-2"
          >
            <Lines text={solutions.title} />
          </h2>
          {solutions.items.map((item, index) => (
            <SolutionPanel
              key={item.route}
              slug={item.route}
              title={item.title}
              body={item.body}
              linkLabel={solutions.linkLabel}
              mockup={mockups[item.route]}
              tone={index === 1 ? 'forest' : 'white'}
              offset={index === 1 ? 'right' : 'left'}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
