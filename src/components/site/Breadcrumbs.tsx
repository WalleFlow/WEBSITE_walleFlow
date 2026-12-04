import { Link } from '@/lib/i18n/navigation';
import type { AppPathname } from '@/lib/i18n/routing';

interface BreadcrumbsProps {
  label: string;
  parent: { href: AppPathname; label: string };
  current: string;
}

/** Visible breadcrumbs above a vertical page's H1 (Solutions / vertical). */
export function Breadcrumbs({ label, parent, current }: BreadcrumbsProps) {
  return (
    <nav aria-label={label} className="mb-[clamp(24px,4vh,40px)]">
      <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
        <li>
          <Link href={parent.href} className="inline-flex min-h-11 items-center text-fg transition-colors duration-200 hover:text-fg-strong">
            <span className="link-underline">{parent.label}</span>
          </Link>
        </li>
        <li aria-current="page" className="flex items-center gap-3 text-fg-muted">
          <span aria-hidden="true" className="h-3.5 w-px rotate-[20deg] bg-current opacity-60" />
          {current}
        </li>
      </ol>
    </nav>
  );
}
