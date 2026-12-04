import { cn } from '@/lib/cn';
import { Lines } from './Lines';

interface PageHeroProps {
  title: string;
  lead?: string;
  /** Home uses the display size; every other page uses the page H1 size. */
  size?: 'display' | 'page';
  /** Calls to action and notes under the lead. */
  children?: React.ReactNode;
}

/**
 * Page header: the page's single H1 and its lead, left-aligned on the 12-column grid. The H1 is
 * the LCP element and is never animated.
 */
export function PageHero({ title, lead, size = 'page', children }: PageHeroProps) {
  const display = size === 'display';

  return (
    <header className="container-site">
      <div className="grid-site pt-[clamp(140px,18vh,220px)] pb-[clamp(72px,12vh,160px)]">
        <div className={cn('col-span-4', display ? 'md:col-span-12' : 'md:col-span-11 lg:col-span-10')}>
          <h1 className={cn(display ? 'text-display' : 'text-h1', 'text-fg-strong')}>
            <Lines text={title} />
          </h1>
          {lead ? (
            <p
              className={cn(
                'max-w-lead text-lead text-fg',
                display ? 'mt-[clamp(24px,3.5vh,40px)]' : 'mt-[clamp(20px,3vh,32px)]',
              )}
            >
              {lead}
            </p>
          ) : null}
          {children}
        </div>
      </div>
    </header>
  );
}
