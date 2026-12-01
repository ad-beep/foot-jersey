'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from '@/hooks/useLocale';
import { useAnalyticsStore } from '@/stores/analytics-store';
import { ProductWall } from '@/components/listing/ProductWall';
import { CATEGORIES } from '@/lib/constants';
import type { Jersey } from '@/types';

interface RecommendationsProps {
  currentJersey: Jersey;
  allJerseys: Jersey[];
}

// "More from {league}": four cards in the normal wall, no carousel.
export function Recommendations({ currentJersey, allJerseys }: RecommendationsProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const getScore = useAnalyticsStore((s) => s.getScore);
  const league = CATEGORIES.find((c) => c.slug === currentJersey.league);

  const picks = useMemo(() => {
    const others = allJerseys.filter((j) => j.id !== currentJersey.id && j.type !== 'mystery');
    const same = others.filter((j) => j.league === currentJersey.league);
    const pool = same.length >= 4 ? same : [...same, ...others.filter((j) => j.type === currentJersey.type && j.league !== currentJersey.league)];
    return pool
      .map((j) => ({ j, s: getScore(j.id) + (j.type === currentJersey.type ? 1 : 0) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.j);
  }, [currentJersey, allJerseys, getScore]);

  if (picks.length === 0) return null;
  const leagueName = league ? (isHe ? league.labelHe : league.labelEn) : null;

  return (
    <section className="py-8 md:py-12 border-t border-border" aria-labelledby="more-heading">
      <div className="flex items-baseline justify-between gap-4 mb-6">
        <h2 id="more-heading" className="t-h2 text-text">
          {leagueName ? (isHe ? `עוד מ${leagueName}` : `More from ${leagueName}`) : isHe ? 'עוד חולצות' : 'More shirts'}
        </h2>
        {league && (
          <Link href={`/${locale}/category/${league.slug}`} className="t-label text-text underline underline-offset-4 hover:no-underline">
            {isHe ? 'לכולן' : 'See all'}
          </Link>
        )}
      </div>
      <ProductWall jerseys={picks} priorityCount={0} />
    </section>
  );
}
