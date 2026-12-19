import type { MetadataRoute } from 'next';
import { settings } from '@/content/defaults';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: settings.siteName,
    short_name: settings.siteName,
    start_url: '/',
    display: 'standalone',
    theme_color: '#F5F2EA',
    background_color: '#F5F2EA',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
