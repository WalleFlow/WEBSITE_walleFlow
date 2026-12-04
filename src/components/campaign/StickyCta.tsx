'use client';

import { useEffect, useState } from 'react';
import { ctaAttributes } from '@/lib/tracking/cta';

interface StickyCtaProps {
  label: string;
  /** In-page anchor of the first form. */
  formAnchor: string;
}

/**
 * Fixed bottom CTA on phones (docs/05). Hidden while a lead form is on screen and while the
 * consent banner is open (both sit at the bottom; max three glass layers).
 */
export function StickyCta({ label, formAnchor }: StickyCtaProps) {
  const [formVisible, setFormVisible] = useState(true);

  useEffect(() => {
    const forms = Array.from(document.querySelectorAll('[data-lp-form]'));
    if (forms.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setFormVisible(visible.size > 0);
      },
      { threshold: 0.15 },
    );
    for (const form of forms) observer.observe(form);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden={formVisible || undefined}
      inert={formVisible || undefined}
      className={
        'fixed inset-x-0 bottom-0 z-40 px-[max(12px,env(safe-area-inset-left))] pb-[max(12px,env(safe-area-inset-bottom))] md:hidden ' +
        'transition-[translate,opacity] duration-(--duration-spring-sheet) ease-(--ease-spring-sheet) ' +
        '[html[data-consent-banner=open]_&]:hidden ' +
        (formVisible
          ? 'pointer-events-none translate-y-full opacity-0'
          : 'translate-y-0 opacity-100')
      }
    >
      <a
        href={`#${formAnchor}`}
        {...ctaAttributes('lp-request', 'lp-sticky')}
        data-surface="forest"
        className="flex h-13 w-full items-center justify-center rounded-pill glass text-[1.0625rem] font-bold text-fg-strong [--glass-alpha:80%]"
      >
        {label}
      </a>
    </div>
  );
}
