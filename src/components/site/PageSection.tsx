import { cn } from '@/lib/cn';
import { RevealLines } from './Lines';

interface PageSectionProps {
  /** Id of the H2, used for aria-labelledby. */
  titleId: string;
  title?: React.ReactNode;
  /** Body sections are forest since the v3 inversion (docs/02); special sections use `white`. */
  surface?: 'forest' | 'cream' | 'white' | 'deep';
  /** Anchor of the section (e.g. "faq"). */
  id?: string;
  /** Follows a section on the same surface: no top padding, the rhythm stays single. */
  continued?: boolean;
  /** Width of the title column. */
  titleClassName?: string;
  /** Extra classes of the section itself (e.g. a hairline on a seam between two light surfaces). */
  className?: string;
  children: React.ReactNode;
}

/**
 * A content section of an inner page: H2 on the text edge of the ledger (column 2 plus the ledger
 * gap; on phones the gutter plus the gap, like the hero), content below on the same edge. Children
 * are placed on the 12-column grid. A string H2 reveals line by line behind a mask when it enters
 * (`data-rise-from="lines"`); give rising blocks `data-rise` and `--rise-i` (see `riseStyle`).
 */
export function PageSection({
  titleId,
  title,
  surface = 'forest',
  id,
  continued = false,
  titleClassName,
  className,
  children,
}: PageSectionProps) {
  return (
    <section
      id={id}
      data-surface={surface}
      aria-labelledby={title ? titleId : undefined}
      className={cn('relative', className)}
    >
      <div className={cn('container-site section-y', continued && 'pt-0!')}>
        <div className="grid-site gap-y-[clamp(40px,5vw,72px)]">
          {title ? (
            <h2
              id={titleId}
              data-rise=""
              data-rise-from={typeof title === 'string' ? 'lines' : undefined}
              className={cn(
                'col-span-4 ledger-pad text-h2 text-fg-strong md:col-span-10 lg:col-span-8 md:col-start-2 lg:col-start-2',
                titleClassName,
              )}
            >
              {typeof title === 'string' ? <RevealLines text={title} /> : title}
            </h2>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}

/**
 * Grid placement of a section body on the ledger text edge. Text steps off the line by the ledger
 * gap at every width, so on phones it starts on the same edge as the hero above it.
 */
export const bodyColumn = 'col-span-4 ledger-pad md:col-span-11 md:col-start-2';

/**
 * Same placement for a surface (card, panel) or a block that draws its own line on phones: it sits
 * on the gutter below 768px and on the ledger text edge from there up.
 */
export const bodyColumnFlush = 'col-span-4 md:col-span-11 md:ledger-pad md:col-start-2';

/** Stagger of the i-th rising block of a list (`data-rise` + `--rise-i`, src/styles/motion.css). */
export function riseStyle(index: number): React.CSSProperties {
  return { '--rise-i': Math.min(index, 6) } as React.CSSProperties;
}
