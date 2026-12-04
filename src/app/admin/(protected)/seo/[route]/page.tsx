import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SeoForm } from '@/components/admin/seo/SeoForm';
import { PageHeader } from '@/components/admin/PageHeader';
import { getDefaultSeo } from '@/content/defaults/content';
import { seoRouteKeySchema } from '@/content/schema/seo';
import { loadMediaOptions } from '@/lib/admin/media-options';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { seo } = adminMessages;

export const metadata: Metadata = { title: seo.title };

export default async function SeoEditPage({ params }: { params: Promise<{ route: string }> }) {
  const { supabase } = await requireStaffPage();
  const parsed = seoRouteKeySchema.safeParse((await params).route);
  if (!parsed.success) notFound();
  const route = parsed.data;

  const [{ data }, media] = await Promise.all([
    supabase.from('seo_pages').select('locale, title, description, noindex, canonical, og_image_path').eq('route_key', route),
    loadMediaOptions(supabase),
  ]);
  const entry = (locale: 'en' | 'es') => {
    const row = data?.find((r) => r.locale === locale);
    const fallback = getDefaultSeo(route, locale);
    return {
      title: row?.title ?? fallback.title,
      description: row?.description ?? fallback.description,
      noindex: row?.noindex ?? fallback.noindex,
      canonical: row?.canonical ?? '',
      ogImagePath: row?.og_image_path ?? '',
    };
  };
  const routes: Record<string, string> = seo.routes;

  return (
    <>
      <PageHeader back={{ href: '/admin/seo', label: seo.back }} title={routes[route] ?? route} />
      <SeoForm initial={{ route, en: entry('en'), es: entry('es') }} media={media} />
    </>
  );
}
