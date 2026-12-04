import { MotionProvider } from '@/components/motion/MotionProvider';
import { SmoothScroll } from '@/components/motion/SmoothScroll';
import { Footer } from './Footer';
import { Nav } from './Nav';
import { SkipLink } from './SkipLink';

/** Chrome shared by every public page and the 404: skip link, nav, main landmark, footer. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <SkipLink />
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer />
      <SmoothScroll />
    </MotionProvider>
  );
}
