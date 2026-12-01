'use client';

import { useLocale } from '@/hooks/useLocale';
import { ListingView } from '@/components/listing/ListingView';
import { useListingFilters } from '@/components/listing/useListingFilters';
import type { Jersey } from '@/types';

export function DiscoverClient({ initialJerseys, bestIds = [] }: { initialJerseys: Jersey[]; bestIds?: string[] }) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const state = useListingFilters(initialJerseys, initialJerseys, { basePath: `/${locale}/discover`, bestIds });

  return (
    <ListingView
      state={state}
      locale={locale}
      title={isHe ? 'כל החולצות' : 'All shirts'}
      crumbs={[{ label: isHe ? 'בית' : 'Home', href: `/${locale}` }, { label: isHe ? 'כל החולצות' : 'All shirts' }]}
      countStyle="of"
      quick="leagues"
    />
  );
}
