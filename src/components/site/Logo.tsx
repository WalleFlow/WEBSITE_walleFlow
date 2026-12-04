import { Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/cn';
import { LogoMark } from './LogoMark';

interface LogoProps {
  /** Accessible name of the home link ("Walle"). */
  label: string;
  /** The lowercase logotype ("walle"). */
  logotype: string;
  className?: string;
}

/** Mark + logotype lockup linking home. Sized by font-size: the mark follows the cap height. */
export function Logo({ label, logotype, className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label={label}
      className={cn(
        'inline-flex min-h-11 items-center gap-[0.32em] rounded-pill text-fg-strong',
        className,
      )}
    >
      <LogoMark className="h-[0.7em] w-auto shrink-0 translate-y-[0.03em]" />
      <span aria-hidden="true" translate="no" className="logotype">
        {logotype}
      </span>
    </Link>
  );
}
