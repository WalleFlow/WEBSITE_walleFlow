import 'server-only';
import type { SessionClient } from '@/lib/auth/staff';

export interface MediaOption {
  path: string;
  label: string;
  url: string;
}

/** Public URL of an object in the `media` bucket. */
export function mediaUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  return `${base}/storage/v1/object/public/media/${encodeURIComponent(path)}`;
}

/** Media library entries for image pickers (newest first). */
export async function loadMediaOptions(supabase: SessionClient): Promise<MediaOption[]> {
  const { data } = await supabase.from('media').select('path, alt_es, alt_en, width, height').order('created_at', { ascending: false }).limit(500);
  return (data ?? []).map((m) => ({
    path: m.path,
    label: `${m.alt_es || m.alt_en || m.path}${m.width && m.height ? ` (${m.width}×${m.height})` : ''}`,
    url: mediaUrl(m.path),
  }));
}
