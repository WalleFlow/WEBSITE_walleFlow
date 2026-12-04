'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
}

/** Read through a local type: other islands may declare their own `window.turnstile` typing. */
function api(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/**
 * Cloudflare Turnstile widget (explicit render). Rendered only when a site key is
 * configured (D-017); Supabase Auth verifies the token server-side when CAPTCHA
 * protection is enabled in its dashboard.
 */
export function Turnstile({
  siteKey,
  action,
  onToken,
  resetSignal = 0,
}: {
  siteKey: string;
  action: string;
  onToken: (token: string | undefined) => void;
  resetSignal?: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const tokenRef = useRef(onToken);
  useLayoutEffect(() => {
    tokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    let cancelled = false;
    function render() {
      const turnstile = api();
      if (cancelled || !container.current || !turnstile || widgetId.current) return;
      widgetId.current = turnstile.render(container.current, {
        sitekey: siteKey,
        action,
        theme: 'light',
        language: 'es',
        callback: (token: string) => tokenRef.current(token),
        'expired-callback': () => tokenRef.current(undefined),
        'error-callback': () => tokenRef.current(undefined),
      });
    }
    if (api()) {
      render();
    } else {
      let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = SCRIPT_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
    }
    return () => {
      cancelled = true;
      if (widgetId.current) api()?.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [siteKey, action]);

  useEffect(() => {
    if (resetSignal > 0 && widgetId.current && api()) {
      api()?.reset(widgetId.current);
      tokenRef.current(undefined);
    }
  }, [resetSignal]);

  return <div ref={container} className="min-h-[65px]" />;
}
