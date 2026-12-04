import { cn } from '@/lib/cn';

interface PageSectionProps {
  /** Id of the H2, used for aria-labelledby. */
  titleId: string;
  title?: React.ReactNode;
  surface?: 'cream' | 'forest' | 'deep';
  /** Anchor of the section (e.g. "faq"). */
  id?: string;
  /** Follows a section on the same surface: no top padding, the rhythm stays single. */
  continued?: boolean;
  /** Width of the title column. */
  titleClassName?: string;
  children: React.ReactNode;
}

/**
 * A content section of an inner page: H2 on the text edge of the ledger (column 2 plus the ledger
 * gap), content below on the same edge. Children are placed on the 12-column grid.
 */
export function PageSection({
  titleId,
  title,
  surface = 'cream',
  id,
  continued = false,
  titleClassName,
  children,
}: PageSectionProps) {
  return (
    <section
      id={id}
      data-surface={surface}
      aria-labelledby={title ? titleId : undefined}
      className="relative"
    >
      <div className={cn('container-site section-y', continued && 'pt-0!')}>
        <div className="grid-site gap-y-[clamp(40px,5vw,72px)]">
          {title ? (
            <h2
              id={titleId}
              className={cn(
                'col-span-4 text-h2 text-fg-strong md:col-span-10 md:ledger-pad lg:col-span-8 md:col-start-2 lg:col-start-2',
                titleClassName,
              )}
            >
              {title}
            </h2>
          ) : null}
          {children}
        </div>
      </div>
    </section>
  );
}

/** Grid placement of a section body on the ledger text edge. */
export const bodyColumn = 'col-span-4 md:col-span-11 md:ledger-pad md:col-start-2';
