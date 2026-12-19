import { ctaAttributes } from '@/lib/tracking/cta';
import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/site/Button';
import { contentHref } from '@/components/site/contentLink';
import { PageHero } from '@/components/site/PageHero';
import { getSection } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'thank-you', { noindex: true });
}

/** After a request: an entry recorded on the ledger (a filled teal node), then How it works. */
export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);

  const hero = await getSection('thank-you', 'hero', locale);
  const href = contentHref(hero.link);

  return (
    <div data-surface="cream" className="flex min-h-[min(88svh,880px)] flex-col justify-center">
      <PageHero title={hero.title} lead={hero.body} node="filled">
        {href ? (
          <div className="mt-8">
            <Button
              href={href}
              variant="tertiary"
              {...ctaAttributes('see_how_it_works', 'thank_you')}
            >
              {hero.link.label}
            </Button>
          </div>
        ) : null}
      </PageHero>
    </div>
  );
}
