import { Noto_Sans_Hebrew } from 'next/font/google';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { isValidLocale, getDirection } from '@/i18n/config';
import { ExitIntentPopup } from '@/components/ui/ExitIntentPopup';
import { getDictionary } from '@/i18n/dictionaries';
import { DEFAULT_LOCALE, SITE_URL } from '@/lib/constants';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { organizationSchema } from '@/lib/schema';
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

// One family: Noto Sans Hebrew (Hebrew + Latin), variable weight 100–900 and width 62.5–100.
// Weight is omitted so the full variable range ships (required when `axes` is set).
const noto = Noto_Sans_Hebrew({
  subsets:  ['hebrew', 'latin'],
  axes:     ['wdth'],
  variable: '--font-sans',
  display:  'swap',
  preload:  true,
  fallback: ['Arial', 'sans-serif'],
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
      className={noto.variable}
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
      <body className="font-sans bg-bg text-text min-h-screen">
        <ToastProvider>
          <Header dict={dict} />
          <main className="min-h-screen pb-20" style={{ paddingTop: 'var(--header-h)' }}>
            {children}
          </main>
          <Footer />
          <Dock />
          <CartDrawer dict={dict} />
          <ExitIntentPopup />
        </ToastProvider>
        <Analytics />
        <SpeedInsights />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
