import { Lato } from 'next/font/google';

/**
 * Lato is the only typeface (docs/02). Upright weights are preloaded (latin); latin-ext glyphs
 * remain available through unicode-range without preloading. The italic is used only by the
 * tagline, so it is not preloaded.
 */
export const lato = Lato({
  weight: ['300', '400', '700', '900'],
  style: 'normal',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-lato',
});

export const latoItalic = Lato({
  weight: '400',
  style: 'italic',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--font-lato-italic',
});
