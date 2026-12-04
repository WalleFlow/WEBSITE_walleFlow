import type { CookieTable as CookieTableData } from '@/lib/tracking/cookie-table';

const columns = ['name', 'provider', 'purpose', 'category', 'duration'] as const;

/**
 * `[[cookie-table]]` in the Cookie Policy: the first-party cookies plus one row per measurement
 * integration ACTIVE in Admin → Medición (built by `getCookieTable`, src/lib/tracking).
 */
export function CookieTable({ table }: { table: CookieTableData }) {
  return (
    // Scrolls sideways on narrow screens: focusable and named so keyboard users can scroll it too.
    <div
      role="region"
      aria-label={table.caption}
      tabIndex={0}
      className="-mx-1 mt-6 overflow-x-auto rounded-sm px-1"
    >
      <table className="w-full min-w-[36rem] border-collapse text-left text-small">
        <caption className="pb-3 text-left font-bold text-fg-strong">{table.caption}</caption>
        <thead>
          <tr className="border-b border-hairline">
            {columns.map((column) => (
              <th key={column} scope="col" className="py-3 pr-4 font-bold text-fg-muted">
                {table.columns[column]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.key} className="border-b border-hairline align-top">
              <th scope="row" className="py-4 pr-4 font-bold text-fg-strong">
                <code className="font-sans whitespace-nowrap">{row.name}</code>
              </th>
              <td className="py-4 pr-4">{row.provider}</td>
              <td className="py-4 pr-4">{row.purpose}</td>
              <td className="py-4 pr-4 whitespace-nowrap">{row.category}</td>
              <td className="py-4">{row.duration}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
