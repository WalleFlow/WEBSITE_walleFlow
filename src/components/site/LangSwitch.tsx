'use client';

import { m, useSpring } from 'motion/react';
import { useLocale } from 'next-intl';
import { useEffect, useState } from 'react';
import { springOptions } from '@/components/motion/springs';
import { prefersReducedMotion } from '@/components/motion/useReducedMotionPreference';
import { cn } from '@/lib/cn';
import { LOCALE_COOKIE } from '@/lib/i18n/detect';
import { getPathname, usePathname } from '@/lib/i18n/navigation';
import { routing, type AppLocale } from '@/lib/i18n/routing';

export interface LangSwitchLabels {
  /** Group name ("Language"). */
  label: string;
  /** Full names, read by screen readers instead of the short labels ("English", "Español"). */
  names: Record<AppLocale, string>;
  /** Visible short labels ("EN", "ES"). */
  short: Record<AppLocale, string>;
}

interface LangSwitchProps {
  labels: LangSwitchLabels;
  className?: string;
}

const SEGMENT = 44; // px, width of each option

/** Same cookie next-intl writes; the root redirect in proxy.ts reads it (docs/01). */
function rememberLocale(locale: AppLocale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; samesite=lax`;
}

/**
 * iOS-style segmented EN | ES control. Each option is a real, crawlable link to the same page in
 * the other language. The glass thumb slides optimistically (ui spring) as soon as it is clicked.
 * Hrefs are the clean localized URLs (no "/en" prefix that would redirect); the click stores the
 * choice in the NEXT_LOCALE cookie so "/" does not send an English choice back to "/es".
 * Plain <a> on purpose: changing language is a full document load, so <html lang>, metadata and
 * alternates are always fresh (a soft navigation across [locale] root layouts proved racy). The
 * old page stays painted while the next loads, which is when the thumb slides.
 */
export function LangSwitch({ labels, className }: LangSwitchProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const [pending, setPending] = useState<AppLocale | null>(null);
  const active = pending ?? locale;
  const index = routing.locales.indexOf(active);
  const x = useSpring(index * SEGMENT, springOptions.ui);

  useEffect(() => {
    if (prefersReducedMotion()) x.jump(index * SEGMENT);
    else x.set(index * SEGMENT);
  }, [index, x]);

  return (
    <div
      role="group"
      aria-label={labels.label}
      className={cn('glass-well relative flex w-fit rounded-pill p-1', className)}
    >
      <m.span
        aria-hidden="true"
        className="absolute top-1 left-1 h-9 w-11 rounded-pill border border-[rgb(255_255_255/0.14)] bg-[rgb(255_255_255/0.16)] shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_2px_8px_-2px_rgb(0_0_0/0.35)]"
        style={{ x }}
      />
      {routing.locales.map((option) => {
        const current = option === active;
        return (
          <a
            key={option}
            href={getPathname({ href: pathname, locale: option })}
            hrefLang={option}
            lang={option}
            aria-current={option === locale ? 'true' : undefined}
            onClick={() => {
              rememberLocale(option);
              setPending(option);
            }}
            className={cn(
              'relative z-10 flex h-9 w-11 items-center justify-center rounded-pill text-small font-bold tracking-[0.04em]',
              'transition-colors duration-200 before:absolute before:-inset-y-1 before:inset-x-0 before:content-[""]',
              current ? 'text-fg-strong' : 'text-fg hover:text-fg-strong',
            )}
          >
            <span aria-hidden="true">{labels.short[option]}</span>
            <span className="sr-only">{labels.names[option]}</span>
          </a>
        );
      })}
    </div>
  );
}
