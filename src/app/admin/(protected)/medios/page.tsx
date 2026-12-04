import type { Metadata } from 'next';
import { MediaLibrary } from '@/components/admin/media/MediaLibrary';
import { MediaUploader } from '@/components/admin/media/MediaUploader';
import { PageHeader } from '@/components/admin/PageHeader';
import { mediaUrl } from '@/lib/admin/media-options';
import { adminMessages } from '@/lib/admin/messages';
import { requireStaffPage } from '@/lib/auth/page-guard';

const { media } = adminMessages;

export const metadata: Metadata = { title: media.title };

export default async function MediaPage() {
  const { supabase } = await requireStaffPage();
  const { data } = await supabase.from('media').select('id, path, alt_en, alt_es, width, height, mime, size_bytes, created_at').order('created_at', { ascending: false });
  return (
    <>
      <PageHeader title={media.title} description={media.description} />
      <div className="flex flex-col gap-5">
        <MediaUploader />
        <MediaLibrary
          items={(data ?? []).map((m) => ({
            id: m.id,
            path: m.path,
            url: mediaUrl(m.path),
            altEn: m.alt_en,
            altEs: m.alt_es,
            width: m.width,
            height: m.height,
            sizeBytes: m.size_bytes,
          }))}
        />
      </div>
    </>
  );
}
