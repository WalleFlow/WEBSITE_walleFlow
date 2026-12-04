import { cn } from '@/lib/cn';
import { riseStyle } from './PageSection';

export interface RuledRow {
  key: string;
  title: string;
  body: React.ReactNode;
  /** Extra content under the body (a link). */
  extra?: React.ReactNode;
}

interface RuledRowsProps {
  rows: readonly RuledRow[];
  /** Heading level of each row title. */
  headingLevel?: 2 | 3;
  className?: string;
}

/** Ledger rows: a rule, the title on the left, the text on the right (stacked on phones). Each row rises in turn. */
export function RuledRows({ rows, headingLevel = 2, className }: RuledRowsProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <ul className={cn('border-b border-hairline', className)}>
      {rows.map((row, index) => (
        <li
          key={row.key}
          data-rise=""
          style={riseStyle(index)}
          className="grid gap-x-[clamp(32px,4vw,64px)] gap-y-3 border-t border-hairline py-[clamp(28px,3.5vw,44px)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <Heading className="text-h3 text-fg-strong">{row.title}</Heading>
          <div className="max-w-[60ch] text-fg">
            <p>{row.body}</p>
            {row.extra}
          </div>
        </li>
      ))}
    </ul>
  );
}
