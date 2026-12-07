import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/constants';
import { fetchJerseys } from '@/lib/google-sheets';
import { getTopSellingJerseyIds } from '@/lib/product-sales';
import type { Jersey } from '@/types';
import { DiscoverClient } from './client';
import { ListingFallback } from '@/components/listing/ListingFallback';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'כל החולצות' : 'All shirts',
    description: isHe
      ? 'כל חולצות הכדורגל בקטלוג: מועדונים, נבחרות, רטרו וילדים. גרסת אוהד, מיוצרות בהזמנה.'
      : 'Every football shirt in the catalogue: clubs, nations, retro and kids. Fan version, made to order.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/discover`,
      languages: { en: `${SITE_URL}/en/discover`, he: `${SITE_URL}/he/discover` },
    },
  };
}

export default async function DiscoverPage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'en' ? 'en' : 'he';
  const isHe = locale === 'he';
  let initialJerseys: Jersey[] = [];
  let bestIds: string[] = [];
  try {
    initialJerseys = await fetchJerseys();
  } catch {
    initialJerseys = [];
  }
  // Real order data only; the "Best-selling" sort appears only with 8+ ranked ids.
  bestIds = await getTopSellingJerseyIds(48).catch(() => []);
  const known = new Set(initialJerseys.map((j) => j.id));
  bestIds = bestIds.filter((id) => known.has(id));

  // Server-rendered first screen + links to every shirt, for crawlers (see ListingFallback).
  const fallback = (
    <ListingFallback
      locale={locale}
      title={isHe ? 'כל החולצות' : 'All shirts'}
      crumbs={[{ label: isHe ? 'בית' : 'Home', href: `/${locale}` }, { label: isHe ? 'כל החולצות' : 'All shirts' }]}
      jerseys={initialJerseys}
    />
  );

  return (
    <Suspense fallback={fallback}>
      <DiscoverClient initialJerseys={initialJerseys} bestIds={bestIds} />
    </Suspense>
  );
}
