import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostEditor } from '@/components/admin/posts/PostEditor';
import { PageHeader } from '@/components/admin/PageHeader';
import { translationKeySchema } from '@/lib/admin/faqs';
import { loadMediaOptions } from '@/lib/admin/media-options';
import { adminMessages } from '@/lib/admin/messages';
import { isoToMiamiLocal, type PostLocaleInput } from '@/lib/admin/posts';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { posts } = adminMessages;

export const metadata: Metadata = { title: posts.title };

const emptyLocale = (): PostLocaleInput => ({
  enabled: true,
  title: '',
  slug: '',
  excerpt: '',
  bodyMd: '',
  coverPath: '',
  coverAlt: '',
  tags: '',
  authorName: 'Walle',
  status: 'draft',
  publishedAt: '',
  seoTitle: '',
  seoDescription: '',
  ogImagePath: '',
});

export default async function PostEditPage({ params }: { params: Promise<{ key: string }> }) {
  const { supabase } = await requireStaffPage();
  const { key } = await params;
  const media = await loadMediaOptions(supabase);

  if (key === 'nuevo') {
    return (
      <>
        <PageHeader back={{ href: '/admin/recursos', label: posts.back }} title={posts.newTitle} />
        <PostEditor media={media} initial={{ translationKey: null, en: emptyLocale(), es: emptyLocale() }} />
      </>
    );
  }
  if (!translationKeySchema.safeParse(key).success) notFound();
  const { data } = await supabase.from('posts').select('*').eq('translation_key', key);
  if (!data || data.length === 0) notFound();

  const locale = (l: 'en' | 'es'): PostLocaleInput => {
    const row = data.find((r) => r.locale === l);
    if (!row) return { ...emptyLocale(), enabled: false };
    return {
      enabled: true,
      title: row.title,
      slug: row.slug,
      excerpt: row.excerpt,
      bodyMd: row.body_md,
      coverPath: row.cover_path ?? '',
      coverAlt: row.cover_alt ?? '',
      tags: row.tags.join(', '),
      authorName: row.author_name,
      status: row.status === 'published' || row.status === 'scheduled' ? row.status : 'draft',
      publishedAt: isoToMiamiLocal(row.published_at),
      seoTitle: row.seo_title ?? '',
      seoDescription: row.seo_description ?? '',
      ogImagePath: row.og_image_path ?? '',
    };
  };
  const title = data.find((r) => r.locale === 'en')?.title ?? data[0]?.title ?? posts.title;

  return (
    <>
      <PageHeader back={{ href: '/admin/recursos', label: posts.back }} title={title} />
      <PostEditor media={media} initial={{ translationKey: key, en: locale('en'), es: locale('es') }} />
    </>
  );
}
