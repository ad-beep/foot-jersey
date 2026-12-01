import { Suspense } from 'react';
import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/constants';
import { fetchJerseys } from '@/lib/google-sheets';
import { getTopSellingJerseyIds } from '@/lib/product-sales';
import type { Jersey } from '@/types';
import { DiscoverClient } from './client';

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

export default async function DiscoverPage() {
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

  return (
    <Suspense>
      <DiscoverClient initialJerseys={initialJerseys} bestIds={bestIds} />
    </Suspense>
  );
}
