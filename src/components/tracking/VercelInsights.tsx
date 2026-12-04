import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

/**
 * Vercel Web Analytics and Speed Insights (docs/05): cookie-less, first-party (`/_vercel/…`),
 * so they do not wait for consent and need no CSP changes. Both must be enabled in the Vercel
 * project first; until then their scripts would 404, so the mount is gated by
 * `NEXT_PUBLIC_VERCEL_INSIGHTS=1` (docs/DECISIONS.md D-170).
 */
export function VercelInsights() {
  if (process.env.NEXT_PUBLIC_VERCEL_INSIGHTS !== '1') return null;
  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
