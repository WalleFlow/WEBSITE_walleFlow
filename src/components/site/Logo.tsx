import { Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/cn';
import { Wordmark } from './graphics/Wordmark';

interface LogoProps {
  /** Accessible name of the home link ("Walle"). */
  label: string;
  /** The letters that follow the mark ("alle", `common.logotypeTail`). */
  tail: string;
  /** Below 360px only the mark is shown (the nav). */
  collapse?: boolean;
  className?: string;
}

/** The lockup linking home. Sized by font-size: the mark is the cap-height initial of "Walle". */
export function Logo({ label, tail, collapse = false, className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn('inline-flex min-h-11 items-center rounded-pill text-fg-strong', className)}
    >
      {/* The name is text, not aria-label: the visible letters ("alle") are only part of it. */}
      <span className="sr-only">{label}</span>
      <Wordmark tail={tail} collapse={collapse} />
    </Link>
  );
}
