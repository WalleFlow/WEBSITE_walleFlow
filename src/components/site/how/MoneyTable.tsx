import type { SectionData } from '@/content/schema/sections';
import { cn } from '@/lib/cn';

interface MoneyTableProps {
  money: SectionData<'how-it-works', 'money'>;
  labelledBy: string;
}

/**
 * "Where the money is at each step": a real table with ruled rows, the step in bold and the
 * "Throughout" row under a double rule. On phones every row stacks; explicit ARIA roles keep the
 * table semantics when the cells become blocks, and the column labels repeat as decorative
 * generated text (hidden from assistive technology).
 */
export function MoneyTable({ money, labelledBy }: MoneyTableProps) {
  const rows = [...money.rows.map((row) => ({ ...row, total: false })), { ...money.throughout, total: true }];
  const cell =
    'block py-1 max-md:before:block max-md:before:text-small max-md:before:font-bold max-md:before:text-fg-muted max-md:before:content-[attr(data-label)_/_""] md:table-cell md:py-6 md:pr-8';

  return (
    <table role="table" aria-labelledby={labelledBy} data-rise="" className="block w-full text-left md:table">
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row">
          <th role="columnheader" scope="col" className="pb-4 text-small font-bold text-fg-muted md:pr-8">
            {money.columns.step}
          </th>
          <th role="columnheader" scope="col" className="pb-4 text-small font-bold text-fg-muted md:pr-8">
            {money.columns.what}
          </th>
          <th role="columnheader" scope="col" className="pb-4 text-small font-bold text-fg-muted">
            {money.columns.who}
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block md:table-row-group">
        {rows.map((row) => (
          <tr
            key={row.step}
            role="row"
            className={cn(
              'block py-5 md:table-row md:py-0',
              row.total ? 'pt-7 max-md:rule-double md:pt-0 md:[&>*]:rule-double' : 'border-t border-hairline',
            )}
          >
            <th
              role="rowheader"
              scope="row"
              className="block pb-2 text-[1.125rem] font-black text-fg-strong md:table-cell md:w-[22%] md:py-6 md:pr-8 md:pb-6"
            >
              {row.step}
            </th>
            <td role="cell" data-label={money.columns.what} className={cn(cell, 'text-fg')}>
              {row.what}
            </td>
            <td role="cell" data-label={money.columns.who} className={cn(cell, 'mt-2 text-fg-muted md:mt-0 md:pr-0')}>
              {row.who}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
