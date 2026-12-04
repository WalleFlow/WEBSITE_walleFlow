import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StaticPage } from '@/components/site/StaticPage';
import { resolveLocale } from '@/lib/i18n/locale';
import { routing } from '@/lib/i18n/routing';
import { isLegalDoc, legalDocs } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/metadata';

interface PageProps {
  params: Promise<{ locale: string; doc: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => legalDocs.map((doc) => ({ locale, doc })));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, doc } = await params;
  const locale = resolveLocale(rawLocale);
  if (!isLegalDoc(doc)) notFound();
  return pageMetadata(locale, doc);
}

export default async function Page({ params }: PageProps) {
  const { locale: rawLocale, doc } = await params;
  const locale = resolveLocale(rawLocale);
  if (!isLegalDoc(doc)) notFound();
  return <StaticPage locale={locale} pageKey={doc} />;
}
