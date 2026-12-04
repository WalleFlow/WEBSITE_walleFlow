import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { resolveLocale } from '@/lib/i18n/locale';

interface CatchAllProps {
  params: Promise<{ locale: string; rest: string[] }>;
}

/** Any unmatched URL lands here so the localized not-found.tsx renders with a 404 status. */
export default async function CatchAllPage({ params }: CatchAllProps) {
  const locale = resolveLocale((await params).locale);
  setRequestLocale(locale);
  notFound();
}
