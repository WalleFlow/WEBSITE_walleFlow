import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface LedgerRailProps {
  /** Classes of the 1px line itself (e.g. a fade at the top of the hero). */
  lineClassName?: string;
  /** Hide the line (nodes or elbows only). */
  bare?: boolean;
  children?: ReactNode;
}

/**
 * The ledger line of a section: a 1px rule on the left edge of column 2 (20px from the edge on
 * phones), behind the content. Children are positioned on the line (nodes, elbows, drops).
 * Every section draws its own segment, so the line is continuous across the page.
 */
export function LedgerRail({ lineClassName, bare, children }: LedgerRailProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="container-site h-full">
        <div className="grid-site h-full">
          <div className="relative col-start-1 md:col-start-2">
            {bare ? null : (
              <span className={cn('absolute inset-y-0 left-0 w-px bg-hairline', lineClassName)} />
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
