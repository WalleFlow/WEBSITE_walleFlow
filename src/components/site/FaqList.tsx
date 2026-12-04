import type { Faq } from '@/content/schema/faq';
import type { AppLocale } from '@/lib/i18n/routing';
import { cn } from '@/lib/cn';
import { Markdown } from './Markdown';

interface FaqListProps {
  faqs: readonly Faq[];
  locale: AppLocale;
  /** Groups the items so only one stays open at a time (<details name>). Unique per page. */
  name: string;
  className?: string;
}

/**
 * Accessible accordion built on native <details>/<summary>: keyboard, screen readers, find-in-page
 * and no-JS all work. The answer height opens with a spring in browsers that can interpolate
 * `auto` (CSS only, see globals.css); elsewhere it opens instantly. Answers are sanitized
 * Markdown. Reusable by any page or campaign landing: pass the FAQs from getFaqs().
 */
export function FaqList({ faqs, locale, name, className }: FaqListProps) {
  if (faqs.length === 0) return null;

  return (
    <div data-faq="" className={cn('[&>details:first-child]:border-t [&>details:first-child]:border-hairline', className)}>
      {faqs.map((faq) => (
        <details key={faq.translationKey} name={name} className="border-b border-hairline">
          <summary className="flex cursor-pointer items-start justify-between gap-8 py-6 text-[1.25rem] leading-[1.35] font-bold tracking-[-0.01em] text-fg-strong md:py-7">
            <span className="max-w-[40ch]">{faq.question}</span>
            <span data-faq-icon="" aria-hidden="true" className="relative mt-[0.4em] block size-4 shrink-0">
              <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rounded-pill bg-current" />
              <span className="absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 rotate-90 rounded-pill bg-current" />
            </span>
          </summary>
          <div className="max-w-prose pr-10 pb-8 text-fg-muted [&_a]:text-fg-strong [&_a]:underline [&_a]:underline-offset-[0.2em] [&_p+p]:mt-3">
            <Markdown locale={locale}>{faq.answer}</Markdown>
          </div>
        </details>
      ))}
    </div>
  );
}
