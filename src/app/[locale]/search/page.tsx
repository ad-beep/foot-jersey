import { Suspense } from 'react';
import type { Metadata } from 'next';
import { fetchJerseys } from '@/lib/google-sheets';
import type { Jersey } from '@/types';
import { SearchPageClient } from './client';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { q?: string };
}): Promise<Metadata> {
  return {
    title: params.locale === 'he'
      ? (searchParams.q ? `חיפוש: ${searchParams.q}` : 'חיפוש')
      : (searchParams.q ? `Search: ${searchParams.q}` : 'Search'),
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage() {
  let initialJerseys: Jersey[] = [];
  try {
    initialJerseys = await fetchJerseys();
  } catch {
    initialJerseys = [];
  }

  return (
    <Suspense>
      <SearchPageClient initialJerseys={initialJerseys} />
    </Suspense>
  );
}
