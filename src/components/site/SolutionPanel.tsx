import { ctaAttributes } from '@/lib/tracking/cta';
import type { SolutionSlug } from '@/lib/routes';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { VerticalArtTilt } from './graphics/VerticalArtTilt';
import { VerticalPanelArt } from './graphics/VerticalPanelArt';
import { SettlementText } from './SettlementText';
import { SolutionMockup, type SolutionMockupData } from './mockups/SolutionMockup';

export type PanelTone = 'white' | 'cream' | 'forest' | 'deep';

/** Light panels: white and cream. */
export const isLightTone = (tone: PanelTone) => tone === 'white' || tone === 'cream';

interface SolutionPanelProps {
  slug: SolutionSlug;
  title: string;
  body: string;
  linkLabel: string;
  mockup: SolutionMockupData;
  /** Surface of the panel. Home (forest section): deep / cream / deep (docs/02-diseno.md "Revisión v3"). */
  tone: PanelTone;
  /** 9 of 12 columns, offset left (2–10) or right (4–12). */
  offset: 'left' | 'right';
  /** h3 under a section H2 (Home); h2 on the Solutions page. */
  headingLevel?: 2 | 3;
}

/**
 * A wide panel per vertical with its contextual mockup, which overhangs the top edge by 24px on
 * the right, and two large line icons of the vertical behind it (VerticalPanelArt). Panels
 * alternate surface and offset, enter once from their own side and tilt gently under a fine
 * pointer (VerticalArtTilt); they are never a grid of identical cards.
 */
export function SolutionPanel({
  slug,
  title,
  body,
  linkLabel,
  mockup,
  tone,
  offset,
  headingLevel = 3,
}: SolutionPanelProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <article
      data-rise=""
      data-rise-from={offset}
      className={cn(
        'solution-panel col-span-4 md:col-span-10 lg:col-span-9',
        offset === 'left' ? 'md:col-start-2 lg:col-start-2' : 'md:col-start-3 lg:col-start-4',
      )}
    >
      <VerticalArtTilt
        surface={tone}
        className={cn(
          'squircle relative grid gap-x-10 gap-y-10 rounded-card p-[clamp(28px,4.5vw,64px)] md:grid-cols-[minmax(0,1fr)_auto]',
          isLightTone(tone)
            ? 'shadow-[0_1px_0_rgb(255_255_255),0_40px_80px_-56px_color-mix(in_oklab,var(--color-forest)_40%,transparent)]'
            : 'shadow-[0_40px_80px_-48px_color-mix(in_oklab,var(--color-forest-abyss)_80%,transparent)]',
        )}
      >
        <VerticalPanelArt slug={slug} tone={tone} />
        <div className="relative order-2 flex flex-col items-start md:order-1 md:pt-2">
          <Heading className="max-w-[18ch] text-[clamp(1.75rem,1.6vw+1.1rem,2.5rem)] leading-[1.08] font-black tracking-[-0.025em] text-fg-strong">
            {title}
          </Heading>
          <p className="mt-5 max-w-[44ch] text-fg">
            <SettlementText text={body} />
          </p>
          <div className="mt-auto pt-6">
            <Button
              href={`/solutions/${slug}`}
              variant="tertiary"
              size="md"
              {...ctaAttributes(`explore_${slug.replaceAll('-', '_')}`, 'home_solutions')}
            >
              {linkLabel}
            </Button>
          </div>
        </div>
        <div className="relative order-1 -mt-[calc(clamp(28px,4.5vw,64px)+24px)] flex items-start justify-end md:order-2">
          <div data-tilt-target="" className="w-full max-w-76">
            <SolutionMockup slug={slug} data={mockup} />
          </div>
        </div>
      </VerticalArtTilt>
    </article>
  );
}
