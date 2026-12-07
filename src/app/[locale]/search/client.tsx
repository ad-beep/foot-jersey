'use client';

import { whatsappUrl } from '@/config/store';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLocale } from '@/hooks/useLocale';
import { ProductWall } from '@/components/listing/ProductWall';
import { Chip } from '@/components/listing/Chip';
import { saveRecentSearch, findSuggestion, buildTeamIndex } from '@/components/search/SearchBar';
import { getJerseyName } from '@/lib/utils';
import { searchJerseys } from '@/lib/search';
import type { Jersey } from '@/types';

type SortKey = 'relevance' | 'newest' | 'price-asc' | 'price-desc';

const SORT_OPTIONS: { key: SortKey; en: string; he: string }[] = [
  { key: 'relevance', en: 'Best match', he: 'הכי מתאים' },
  { key: 'newest', en: 'New', he: 'חדש' },
  { key: 'price-asc', en: 'Price ↑', he: 'מחיר ↑' },
  { key: 'price-desc', en: 'Price ↓', he: 'מחיר ↓' },
];

function relevanceScore(jersey: Jersey, q: string, locale: 'en' | 'he'): number {
  const lower = q.toLowerCase();
  let score = 0;
  const name = getJerseyName(jersey, locale).toLowerCase();
  const teamName = jersey.teamName.toLowerCase();
  const altName = getJerseyName(jersey, locale === 'he' ? 'en' : 'he').toLowerCase();

  if (name === lower || teamName === lower || altName === lower) score += 100;
  if (name.startsWith(lower) || teamName.startsWith(lower) || altName.startsWith(lower)) score += 50;
  if (name.includes(lower) || teamName.includes(lower) || altName.includes(lower)) score += 20;
  if (jersey.tags.join(' ').toLowerCase().includes(lower)) score += 10;
  if (jersey.league.toLowerCase().includes(lower)) score += 10;
  if (jersey.category.toLowerCase().includes(lower)) score += 5;

  return score;
}

function sortJerseys(jerseys: Jersey[], sortKey: SortKey, query: string, locale: 'en' | 'he'): Jersey[] {
  const sorted = [...jerseys];
  switch (sortKey) {
    case 'relevance':
      sorted.sort((a, b) => relevanceScore(b, query, locale) - relevanceScore(a, query, locale));
      break;
    case 'newest':
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
  }
  return sorted;
}

const PAGE_SIZE = 24;

export function SearchPageClient({ initialJerseys }: { initialJerseys: Jersey[] }) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') ?? '';

  const [allJerseys] = useState<Jersey[]>(initialJerseys);
  const [loading] = useState(false);
  const [sort, setSort] = useState<SortKey>('relevance');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Save query to recent searches
  useEffect(() => {
    if (query.trim()) saveRecentSearch(query.trim());
  }, [query]);

  // Reset visible count when query or sort changes
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [query, sort]);

  // Filter + sort — every query token must match (AND), exact team matches first.
  const results = useMemo(() => {
    if (!query.trim()) return [];
    const filtered = searchJerseys(allJerseys, query);
    return sortJerseys(filtered, sort, query, locale);
  }, [allJerseys, query, sort, locale]);

  // "Did you mean?" suggestion
  const suggestion = useMemo(() => {
    if (!query.trim() || results.length > 0) return null;
    const teamNames = buildTeamIndex(allJerseys, locale);
    return findSuggestion(query, teamNames);
  }, [query, results.length, allJerseys, locale]);

  const visibleResults = results.slice(0, visibleCount);
  const hasMore = visibleCount < results.length;


  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
      <h1 className="t-h1 text-text">
        {query
          ? isHe ? <>חיפוש: <bdi>{query}</bdi></> : <>Search: <bdi>{query}</bdi></>
          : isHe ? 'חיפוש' : 'Search'}
      </h1>
      {query && (
        <p className="t-meta text-text-muted mt-2" role="status" aria-live="polite">
          {isHe
            ? <>מציג <bdi dir="ltr">{visibleResults.length}</bdi> מתוך <bdi dir="ltr">{results.length}</bdi></>
            : <>Showing <bdi dir="ltr">{visibleResults.length}</bdi> of <bdi dir="ltr">{results.length}</bdi></>}
        </p>
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="mt-6 flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0" role="group" aria-label={isHe ? 'מיון' : 'Sort'}>
            {SORT_OPTIONS.map((o) => (
              <Chip key={o.key} selected={sort === o.key} onClick={() => setSort(o.key)}>
                {isHe ? o.he : o.en}
              </Chip>
            ))}
          </div>
          <ProductWall jerseys={visibleResults} className="mt-6" />
          {hasMore && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
                className="t-label h-12 px-6 bg-bg border border-border-strong text-text hover:bg-surface"
              >
                {isHe ? 'הצגת עוד 24' : 'Show 24 more'}
              </button>
            </div>
          )}
        </>
      )}

      {loading && <ProductWall jerseys={[]} loading className="mt-6" />}

      {!loading && query && results.length === 0 && (
        <div className="py-12 max-w-prose">
          <p className="t-h2 text-text">
            {isHe ? <>אין תוצאות ל״<bdi>{query}</bdi>״.</> : <>No results for &ldquo;<bdi>{query}</bdi>&rdquo;.</>}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            {suggestion && (
              <button
                type="button"
                onClick={() => router.push(`/${locale}/search?q=${encodeURIComponent(suggestion)}`)}
                className="t-body h-11 text-text underline underline-offset-4 hover:no-underline"
              >
                {isHe ? <>התכוונתם ל<bdi>{suggestion}</bdi>?</> : <>Did you mean <bdi>{suggestion}</bdi>?</>}
              </button>
            )}
            <Link href={`/${locale}/discover`} className="t-label inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
              {isHe ? 'לכל החולצות' : 'All shirts'}
            </Link>
            <a
              href={whatsappUrl(isHe ? `היי, חיפשתי "${query}" ולא מצאתי. אפשר לבדוק?` : `Hi, I searched for "${query}" and could not find it. Can you check?`)}
              target="_blank"
              rel="noopener noreferrer"
              className="t-label inline-flex items-center gap-2 h-11 text-text underline underline-offset-4 hover:no-underline"
            >
              <WhatsAppIcon className="w-5 h-5" />
              {isHe ? 'לא מצאתם? נבדוק בשבילכם בוואטסאפ' : "Can't find it? Ask us on WhatsApp"}
            </a>
          </div>
        </div>
      )}

      {!loading && !query && (
        <p className="t-body text-text-muted mt-4">
          {isHe ? 'כתבו שם של קבוצה, נבחרת או עונה בשורת החיפוש למעלה.' : 'Type a club, nation or season in the search bar above.'}
        </p>
      )}
    </div>
  );
}
