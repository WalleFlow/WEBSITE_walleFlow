'use client';

import type { ReactNode } from 'react';
import { openPreferences } from './consentStore';

interface CookieSettingsButtonProps {
  children: ReactNode;
  className?: string;
}

/**
 * Reopens the preferences sheet ("Cookie settings" / "Your privacy choices" in the footer).
 * A real <button>: it acts on the page, it does not navigate (no href="#").
 */
export function CookieSettingsButton({ children, className }: CookieSettingsButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      data-consent-open=""
      onClick={openPreferences}
      className={className}
    >
      {children}
    </button>
  );
}
