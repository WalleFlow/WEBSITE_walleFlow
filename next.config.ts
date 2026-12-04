import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const isProd = process.env.NODE_ENV === 'production';

/*
 * Content-Security-Policy of HTML pages: built per request by src/proxy.ts (nonce + active
 * integrations, src/lib/security/csp.ts; enforced since phase 9, D-130). Only the static headers
 * stay here, plus the minimal policy of the non-HTML routes the proxy does not see.
 */

/** Same value as NON_HTML_CSP in src/lib/security/csp.ts (kept literal: no `@/` alias here). */
const nonHtmlCsp = "default-src 'none'; frame-ancestors 'none'";

/** Routes that never return an HTML document (the proxy matcher skips them). */
const nonHtmlSources = [
  '/api/:path*',
  '/sitemap.xml',
  '/robots.txt',
  '/llms.txt',
  '/manifest.webmanifest',
  '/.well-known/:path*',
  '/og/:path*',
];

/**
 * Server Actions accept same-origin requests (Next checks Origin against Host). Extra allowed
 * hosts: the canonical site host and the two production `*.vercel.app` aliases. Never a wildcard.
 */
function serverActionOrigins(): string[] {
  const hosts = new Set(['walleflow.vercel.app', 'walle-web-lac.vercel.app']);
  try {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (site) hosts.add(new URL(site).host);
  } catch {
    // Invalid NEXT_PUBLIC_SITE_URL: only the explicit hosts above.
  }
  return [...hosts];
}

const permissionsPolicy = [
  'accelerometer',
  'autoplay',
  'bluetooth',
  'browsing-topics',
  'camera',
  'display-capture',
  'geolocation',
  'gyroscope',
  'magnetometer',
  'microphone',
  'midi',
  'payment',
  'serial',
  'usb',
]
  .map((feature) => `${feature}=()`)
  .join(', ');

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: permissionsPolicy },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Legacy clickjacking protection next to CSP `frame-ancestors 'none'` (old browsers).
  { key: 'X-Frame-Options', value: 'DENY' },
  ...(isProd
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  // Parallel build agents and CI can isolate their output with NEXT_DIST_DIR.
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverActions: { allowedOrigins: serverActionOrigins() },
  },
  async headers() {
    // Phase 7: Vercel preview deployments are never indexed (docs/05; robots.ts disallows all).
    const previewHeaders =
      process.env.VERCEL_ENV === 'preview' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : [];
    return [
      { source: '/:path*', headers: [...securityHeaders, ...previewHeaders] },
      ...nonHtmlSources.map((source) => ({
        source,
        headers: [{ key: 'Content-Security-Policy', value: nonHtmlCsp }],
      })),
    ];
  },
};

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts');

export default withNextIntl(nextConfig);
