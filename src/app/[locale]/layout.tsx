import { Big_Shoulders_Display, Archivo, IBM_Plex_Mono, Heebo } from 'next/font/google';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { isValidLocale, getDirection } from '@/i18n/config';
import { ExitIntentPopup } from '@/components/ui/ExitIntentPopup';
import { getDictionary } from '@/i18n/dictionaries';
import { DEFAULT_LOCALE, SITE_URL } from '@/lib/constants';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { organizationSchema } from '@/lib/schema';
// WhatsApp float is purely interactive — fine to skip SSR
const WhatsAppFloat = dynamic(
  () => import('@/components/layout/WhatsAppFloat').then(m => ({ default: m.WhatsAppFloat })),
  { ssr: false },
);
import { Dock } from '@/components/layout/Dock';
import { ToastProvider } from '@/components/ui/toast';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import type { Locale } from '@/types';

// Lazy-load heavy components that aren't needed for initial paint
const CartDrawer = dynamic(
  () => import('@/components/cart/CartDrawer').then(m => ({ default: m.CartDrawer })),
  { ssr: false },
);

// ── "Matchday Press" font stack ─────────────────────────────────────────────
// Bold condensed display (scoreboard/terrace energy) in place of the old
// Playfair serif — variable name kept as `playfair` / `--font-playfair` so
// every component already using the `font-playfair` Tailwind class picks up
// the new look with zero changes.
const playfair = Big_Shoulders_Display({
  subsets:  ['latin'],
  variable: '--font-playfair',
  display:  'swap',
  weight:   ['600', '700', '800', '900'],
});

const interTight = Archivo({
  subsets:  ['latin'],
  variable: '--font-inter-tight',
  display:  'swap',
  weight:   ['400', '500', '600', '700', '800'],
  style:    ['normal', 'italic'],
});

const jetbrains = IBM_Plex_Mono({
  subsets:  ['latin'],
  variable: '--font-jetbrains',
  display:  'swap',
  weight:   ['400', '500', '600'],
});

const heebo = Heebo({
  subsets:  ['hebrew'],
  variable: '--font-heebo',
  display:  'swap',
  weight:   ['400', '500', '600', '700'],
});

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'he' }];
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!isValidLocale(params.locale)) notFound();
  const locale: Locale = params.locale as Locale;
  const direction      = getDirection(locale);
  const dict           = await getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={direction}
      className={`${playfair.variable} ${interTight.variable} ${jetbrains.variable} ${heebo.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* DNS-prefetch for upstream image sources */}
        <link rel="dns-prefetch" href="https://cdn.shopify.com" />
        <link rel="dns-prefetch" href="https://firebasestorage.googleapis.com" />
        {/* Hreflang alternates for bilingual SEO */}
        <link rel="alternate" hrefLang="en" href={`${SITE_URL}/en`} />
        <link rel="alternate" hrefLang="he" href={`${SITE_URL}/he`} />
        <link rel="alternate" hrefLang="x-default" href={`${SITE_URL}/en`} />
        {/* Organization + WebSite + SearchAction schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }}
        />
      </head>
      <body
        className={locale === 'he' ? 'font-heebo' : 'font-sans'}
        style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', minHeight: '100vh' }}
      >
        <ToastProvider>
          <Header dict={dict} />
          <main className="min-h-screen pt-16 pb-20">
            {children}
          </main>
          <Footer />
          <Dock />
          <CartDrawer dict={dict} />
          <WhatsAppFloat />
          <ExitIntentPopup />
        </ToastProvider>
        <Analytics />
        <SpeedInsights />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
