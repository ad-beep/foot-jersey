import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FootJersey',
    short_name: 'FootJersey',
    description: 'High-quality football shirts from every league, made to order and shipped across Israel.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#F3ECDF',
    theme_color: '#F3ECDF',
    orientation: 'portrait-primary',
    categories: ['shopping', 'sports'],
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    screenshots: [],
  };
}
