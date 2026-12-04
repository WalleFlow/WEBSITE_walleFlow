import { cn } from '@/lib/cn';
import { LogoMark } from '../LogoMark';

interface WordmarkProps {
  /** The letters after the mark ("alle", `common.logotypeTail`). */
  tail: string;
  /** Hide the tail below 360px, leaving the mark alone (the nav on very narrow phones). */
  collapse?: boolean;
  className?: string;
}

/**
 * The site lockup: the "W" mark is the initial of "Walle", set at cap height on the baseline and
 * followed by "alle" in Lato 900 lowercase. Purely visual: the parent carries the accessible name
 * ("Walle"). Sized by font-size; geometry in src/styles/brand-chrome.css (`.wordmark`).
 */
export function Wordmark({ tail, collapse = false, className }: WordmarkProps) {
  return (
    <span aria-hidden="true" translate="no" className={cn('wordmark', className)}>
      <LogoMark className="wordmark-mark" />
      <span className={cn('wordmark-tail logotype', collapse && 'max-[359px]:hidden')}>{tail}</span>
    </span>
  );
}
