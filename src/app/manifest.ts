import type { MetadataRoute } from 'next';
import { settings } from '@/content/defaults';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: settings.siteName,
    short_name: settings.siteName,
    start_url: '/',
    display: 'standalone',
    theme_color: '#0B4740',
    background_color: '#0B4740',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
