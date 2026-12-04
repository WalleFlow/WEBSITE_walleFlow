import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LandingEditor } from '@/components/admin/landings/LandingEditor';
import { PageHeader } from '@/components/admin/PageHeader';
import { headlineVariantsSchema, landingContentSchema } from '@/content/schema/landing';
import { translationKeySchema } from '@/lib/admin/faqs';
import type { LandingFormInput } from '@/lib/admin/landings';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { landings } = adminMessages;

export const metadata: Metadata = { title: landings.title };

const emptyLocale = (): LandingFormInput['en'] => ({
  slug: '',
  content: {
    headline: '',
    subheadline: '',
    benefits: [
      { title: '', body: '' },
      { title: '', body: '' },
      { title: '', body: '' },
    ],
    ctaLabel: '',
  },
  variants: [],
});

export default async function LandingEditPage({ params }: { params: Promise<{ key: string }> }) {
  const { supabase } = await requireStaffPage();
  const { key } = await params;
  const origin = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '');

  if (key === 'nueva') {
    return (
      <>
        <PageHeader back={{ href: '/admin/landings', label: landings.back }} title={landings.newTitle} />
        <LandingEditor
          origin={origin}
          initial={{
            translationKey: null,
            shared: { internalName: '', vertical: 'none', formVariant: 'default', isPublished: false, noindex: true },
            en: emptyLocale(),
            es: emptyLocale(),
          }}
        />
      </>
    );
  }
  if (!translationKeySchema.safeParse(key).success) notFound();
  const { data } = await supabase.from('landing_pages').select('*').eq('translation_key', key);
  if (!data || data.length === 0) notFound();
  const first = data[0]!;
  const locale = (l: 'en' | 'es'): LandingFormInput['en'] => {
    const row = data.find((r) => r.locale === l);
    if (!row) return emptyLocale();
    const content = landingContentSchema.safeParse(row.content);
    const variants = headlineVariantsSchema.safeParse(row.headline_variants);
    return {
      slug: row.slug,
      content: content.success ? content.data : emptyLocale().content,
      variants: variants.success ? variants.data : [],
    };
  };
  const vertical = ['rentals', 'construction-home-services', 'restaurants-bars'].includes(first.vertical ?? '')
    ? (first.vertical as LandingFormInput['shared']['vertical'])
    : 'none';

  return (
    <>
      <PageHeader back={{ href: '/admin/landings', label: landings.back }} title={first.internal_name} />
      <LandingEditor
        origin={origin}
        initial={{
          translationKey: key,
          shared: {
            internalName: first.internal_name,
            vertical,
            formVariant: first.form_variant === 'full' ? 'full' : 'default',
            isPublished: first.is_published,
            noindex: first.noindex,
          },
          en: locale('en'),
          es: locale('es'),
        }}
      />
    </>
  );
}
