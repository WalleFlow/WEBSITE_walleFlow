import type { Metadata } from 'next';
import { StaticPage } from '@/components/site/StaticPage';
import { resolveLocale } from '@/lib/i18n/locale';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = resolveLocale((await params).locale);
  return pageMetadata(locale, 'thank-you', { noindex: true });
}

export default async function Page({ params }: PageProps) {
  const locale = resolveLocale((await params).locale);
  return <StaticPage locale={locale} pageKey="thank-you" />;
}
