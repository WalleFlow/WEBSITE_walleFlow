import { ctaAttributes } from '@/lib/tracking/cta';
import { useTranslations } from 'next-intl';
import { Button } from './Button';

/**
 * 404: an entry missing from the ledger. A fine vertical line with a hollow node, then the
 * message and a way home. Left-aligned, on forest.
 */
export function NotFound() {
  const t = useTranslations('notFound');

  return (
    <section className="container-site">
      <div className="grid-site min-h-[min(76dvh,800px)] pt-[clamp(140px,20vh,240px)] pb-[clamp(72px,12vh,160px)]">
        <div className="relative col-span-4 pl-10 md:col-span-11 md:pl-16 lg:col-span-9">
          <span
            aria-hidden="true"
            className="absolute -top-[clamp(140px,20vh,240px)] -bottom-[clamp(72px,12vh,160px)] left-[5.5px] w-px bg-[linear-gradient(to_bottom,transparent,var(--hairline)_18%,var(--hairline)_82%,transparent)]"
          />
          <span
            aria-hidden="true"
            className="absolute top-[calc(var(--text-h1)*0.5-6.5px)] left-0 size-3 rounded-full border-[1.5px] border-sage bg-forest"
          />
          <h1 className="text-h1 text-fg-strong">{t('title')}</h1>
          <p className="mt-[clamp(20px,3vh,32px)] max-w-lead text-lead text-fg">{t('body')}</p>
          <div className="mt-10">
            <Button href="/" {...ctaAttributes('back_home', 'not_found')}>
              {t('cta')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
