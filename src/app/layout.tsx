import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE_URL } from '@/lib/constants';

export const metadata: Metadata = {
  icons: {
    icon: '/favicon.svg',
    apple: '/icon-192.png',
  },
  // A static file (not app/manifest.ts) so the admin can point to its own.
  manifest: '/site.webmanifest',
  title: {
    default: 'FootJersey',
    template: '%s | FootJersey',
  },
  description:
    "High-quality football shirts from every league, made to order and shipped across Israel. Name and number printing, Bit, PayPal or card payment. חולצות כדורגל באיכות גבוהה מכל הליגות, מיוצרות בהזמנה.",
  keywords: [
    // English
    'football jerseys', 'soccer jerseys', 'buy football jersey Israel',
    'premier league jersey', 'la liga jersey', 'serie a jersey',
    'bundesliga jersey', 'ligue 1 jersey', 'retro football jerseys',
    'world cup 2026 jersey', 'kids football jersey', 'drip jersey',
    'stussy jersey', 'football jersey online', 'football kit Israel',
    'cheap football jerseys',
    'football jersey store Israel', 'where to buy football jersey Israel',
    // Hebrew
    'חולצות כדורגל', 'חולצת כדורגל',
    'קנה חולצת כדורגל', 'חולצות ליגת האלופות', 'חולצות פרמיירליג',
    'חולצות כדורגל ישראל', 'חולצות רטרו', 'חולצות מונדיאל 2026',
    'חולצות ילדים כדורגל', 'FootJersey',
  ],
  metadataBase: new URL(SITE_URL),
  // No site-wide canonical/alternates: each public page sets its own, and a
  // root default made every other page (cart, profile) claim the homepage.
  openGraph: {
    title: 'Football shirts from every league',
    description:
      'High-quality football shirts from every league. Made to order, shipped across Israel in 2–4 weeks.',
    siteName: 'FootJersey',
    locale: 'en_US',
    alternateLocale: 'he_IL',
    type: 'website',
    url: SITE_URL,
    images: [
      {
        url: `${SITE_URL}/opengraph-image`,
        width: 1200,
        height: 630,
        alt: 'FootJersey · Football shirts from every league',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Football shirts from every league',
    description:
      'High-quality football shirts from every league. Made to order, shipped across Israel.',
    images: [`${SITE_URL}/opengraph-image`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  category: 'shopping',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F3ECDF',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
