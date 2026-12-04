import { getLocale } from 'next-intl/server';
import { SiteConsent } from '@/components/consent/SiteConsent';
import { FloatingContact } from '@/components/forms/FloatingContact';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { SceneObserver } from '@/components/motion/SceneObserver';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import type { AppLocale } from '@/lib/i18n/routing';
import { Footer } from './Footer';
import { Nav } from './Nav';
import { PreviewBanner } from './PreviewBanner';
import { SkipLink } from './SkipLink';

/**
 * Chrome shared by every public page and the 404: skip link, nav, main landmark, footer, plus
 * the consent/measurement layer (banner, preferences, scripts after consent), the optional
 * floating contact button (off by default) and the admin preview notice (Draft Mode only).
 */
export async function SiteFrame({ children }: { children: React.ReactNode }) {
  const locale = (await getLocale()) as AppLocale;
  return (
    <MotionProvider>
      <SkipLink />
      <PreviewBanner locale={locale} />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <FloatingContact />
      <SiteConsent locale={locale} />
      <SmoothScroll />
      <SceneObserver />
    </MotionProvider>
  );
}
