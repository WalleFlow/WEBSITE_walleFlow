import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PageJsonLd } from '@/components/seo/PageJsonLd';
import { LegalDocument } from '@/components/site/legal/LegalDocument';
import { getLegalDocument, getSettings } from '@/lib/content';
import { resolveLocale } from '@/lib/i18n/locale';
import { routing } from '@/lib/i18n/routing';
import { isLegalDoc, legalDocs } from '@/lib/routes';
import { pageMetadata } from '@/lib/seo/metadata';
import { getCookieTable } from '@/lib/tracking/cookie-table';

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
  setRequestLocale(locale);

  const [document, settings, t] = await Promise.all([
    getLegalDocument(doc, locale),
    getSettings(),
    getTranslations({ locale, namespace: 'pages' }),
  ]);
  const cookieTable = doc === 'cookies' ? await getCookieTable(locale, settings.tracking) : null;
  const date = new Intl.DateTimeFormat(locale === 'es' ? 'es-US' : 'en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${document.effectiveDate}T00:00:00Z`));

  return (
    <>
      <LegalDocument
        doc={document}
        settings={settings}
        locale={locale}
        cookieTable={cookieTable}
        labels={{
          onThisPage: t('onThisPage'),
          meta: t('legalMeta', { version: document.version, date }),
        }}
      />
      <PageJsonLd routeKey={doc} locale={locale} name={document.title} />
    </>
  );
}
