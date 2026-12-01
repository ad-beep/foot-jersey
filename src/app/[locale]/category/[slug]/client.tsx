'use client';

import { useMemo } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { ListingView } from '@/components/listing/ListingView';
import { ProductWall } from '@/components/listing/ProductWall';
import { useListingFilters } from '@/components/listing/useListingFilters';
import { CATEGORY_NAMES, filterByCategory } from '@/components/listing/filters';
import { CATEGORIES, SPECIAL_SECTIONS } from '@/lib/constants';
import { MAIN_MYSTERY_IDS } from '@/lib/mystery-jerseys';
import type { Jersey } from '@/types';

interface CategoryPageClientProps {
  slug: string;
  initialJerseys: Jersey[];
}

export function CategoryPageClient({ slug, initialJerseys }: CategoryPageClientProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const isLeague = CATEGORIES.some((c) => c.slug === slug);
  const base = useMemo(() => filterByCategory(initialJerseys, slug), [initialJerseys, slug]);
  const state = useListingFilters(base, initialJerseys, { basePath: `/${locale}/category/${slug}`, pinMystery: true });

  const names = CATEGORY_NAMES[slug];
  const title = names ? (isHe ? names.he : names.en) : slug;
  const section = SPECIAL_SECTIONS.find((s) => s.slug === slug);
  const description = section?.description ? (isHe ? section.description.he : section.description.en) : undefined;
  const crumbs = [
    { label: isHe ? 'בית' : 'Home', href: `/${locale}` },
    { label: isHe ? 'כל החולצות' : 'All shirts', href: `/${locale}/discover` },
    { label: title },
  ];

  if (slug === 'mystery-box') {
    const main = base.filter((j) => MAIN_MYSTERY_IDS.has(j.id));
    const rest = base.filter((j) => !MAIN_MYSTERY_IDS.has(j.id));
    return (
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
        <h1 className="t-h1 text-text">{title}</h1>
        {description && <p className="t-body text-text-muted mt-2 max-w-prose">{description}</p>}
        <ProductWall jerseys={main} className="mt-6" />
        {rest.length > 0 && (
          <>
            <h2 className="t-h2 text-text mt-12 mb-4">{isHe ? 'לפי ליגה' : 'By league'}</h2>
            <ProductWall jerseys={rest} priorityCount={0} />
          </>
        )}
      </div>
    );
  }

  return (
    <ListingView
      state={state}
      locale={locale}
      title={title}
      description={description}
      crumbs={crumbs}
      countStyle="n"
      quick={isLeague ? 'kit' : 'leagues'}
      hide={isLeague ? ['leagues'] : []}
    />
  );
}
