import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';
import { DEFAULT_LOCALE, SITE_URL } from '@/lib/constants';
import { fetchJerseys } from '@/lib/google-sheets';
import { getTopSellingJerseyIds } from '@/lib/product-sales';
import HomeClient from './home-client';
import type { Locale, Jersey } from '@/types';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe
      ? 'FootJersey — חולצות כדורגל פרימיום מכל ליגה'
      : 'FootJersey — Premium Football Jerseys from Every League',
    description: isHe
      ? 'קנו חולצות כדורגל פרימיום מהליגות המובילות בעולם. פרמייר ליג, לה ליגה, סרייה A, רטרו, מונדיאל 2026 ועוד. משלוח מהיר לישראל.'
      : 'Shop premium football jerseys from every league worldwide. Premier League, La Liga, Serie A, retro classics, World Cup 2026 and more. Fast shipping to Israel.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}`,
      languages: {
        en: `${SITE_URL}/en`,
        he: `${SITE_URL}/he`,
      },
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: { locale: string };
}) {
  if (!isValidLocale(params.locale)) notFound();
  const locale: Locale = params.locale as Locale;

  let jerseys: Jersey[] = [];
  try {
    jerseys = await fetchJerseys();
  } catch {
    jerseys = [];
  }

  // Most Wanted — ranked by actual sold quantity (productSales counters,
  // incremented on paid orders — see src/lib/product-sales.ts). Falls back to
  // a shuffled sample of real jerseys when there isn't enough sales data yet
  // (e.g. a brand-new product with zero orders) so the carousel is never empty.
  const HOT_COUNT = 15;
  const topSellingIds = await getTopSellingJerseyIds(HOT_COUNT);
  const jerseysById = new Map(jerseys.map((j) => [j.id, j]));

  const ranked = topSellingIds
    .map((id) => jerseysById.get(id))
    .filter((j): j is Jersey => !!j && j.type !== 'mystery');

  const sellableJerseys = jerseys.filter((j) => j.type !== 'mystery');
  const rankedIds = new Set(ranked.map((j) => j.id));
  const filler = sellableJerseys
    .filter((j) => !rankedIds.has(j.id))
    .sort(() => Math.random() - 0.5);

  const hotJerseys = [...ranked, ...filler].slice(0, HOT_COUNT);

  return <HomeClient locale={locale} hotJerseys={hotJerseys} />;
}
