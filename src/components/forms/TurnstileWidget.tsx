'use client';

import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

/*
 * Cloudflare Turnstile, rendered only when NEXT_PUBLIC_TURNSTILE_SITE_KEY exists (D-017).
 * The script loads on the first interaction with the form (`active`), not on page load.
 * "interaction-only": invisible unless Cloudflare needs the visitor to click.
 */

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const TOKEN_TIMEOUT_MS = 15_000;

interface TurnstileRenderOptions {
  sitekey: string;
  action: string;
  language: string;
  theme: 'light' | 'dark' | 'auto';
  appearance: 'always' | 'execute' | 'interaction-only';
  size: 'normal' | 'flexible' | 'compact';
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('turnstile'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export interface TurnstileHandle {
  /** Resolves with a token, or `null` if none arrives in time. */
  getToken: () => Promise<string | null>;
  /** Discards the current token (each token is single-use). */
  reset: () => void;
}

interface TurnstileWidgetProps {
  siteKey: string;
  action: string;
  locale: string;
  active: boolean;
  ref?: Ref<TurnstileHandle>;
}

export function TurnstileWidget({ siteKey, action, locale, active, ref }: TurnstileWidgetProps) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const waiters = useRef<((value: string | null) => void)[]>([]);

  useEffect(() => {
    if (!active || widgetId.current || !container.current) return;
    let cancelled = false;
    const element = container.current;
    loadTurnstile()
      .then((api) => {
        if (cancelled || widgetId.current) return;
        widgetId.current = api.render(element, {
          sitekey: siteKey,
          action,
          language: locale,
          theme: 'light',
          appearance: 'interaction-only',
          size: 'flexible',
          callback: (value) => {
            token.current = value;
            waiters.current.splice(0).forEach((resolve) => resolve(value));
          },
          'expired-callback': () => {
            token.current = null;
          },
          'error-callback': () => {
            token.current = null;
            waiters.current.splice(0).forEach((resolve) => resolve(null));
          },
        });
      })
      .catch(() => {
        waiters.current.splice(0).forEach((resolve) => resolve(null));
      });
    return () => {
      cancelled = true;
    };
  }, [active, siteKey, action, locale]);

  useEffect(
    () => () => {
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
    },
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      getToken: () => {
        if (token.current) return Promise.resolve(token.current);
        return new Promise<string | null>((resolve) => {
          waiters.current.push(resolve);
          setTimeout(() => resolve(token.current), TOKEN_TIMEOUT_MS);
        });
      },
      reset: () => {
        token.current = null;
        if (widgetId.current) window.turnstile?.reset(widgetId.current);
      },
    }),
    [],
  );

  return <div ref={container} className="empty:hidden" />;
}
