import Link from 'next/link';
import { buttonClasses } from '@/components/ui/Button';
import { adminMessages, fmt } from '@/lib/admin/messages';

const { common } = adminMessages;

/** Prev/next links; `hrefFor(page)` builds the URL so filters are preserved. */
export function Pagination({ page, total, pageSize, hrefFor }: { page: number; total: number; pageSize: number; hrefFor: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label={fmt(common.pageOf, { page, total: pages })} className="flex items-center justify-between gap-3 border-t border-forest/10 px-4 py-3 text-[0.8125rem] text-muted">
      <span>{fmt(common.pageOf, { page, total: pages })}</span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link className={buttonClasses('secondary', 'sm')} href={hrefFor(page - 1)}>
            {common.previous}
          </Link>
        ) : null}
        {page < pages ? (
          <Link className={buttonClasses('secondary', 'sm')} href={hrefFor(page + 1)}>
            {common.next}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
