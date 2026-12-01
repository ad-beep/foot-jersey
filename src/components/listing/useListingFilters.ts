'use client';

// Shared listing state with URL sync. Wraps the P0 search engine unchanged:
// searchJerseys + buildSearchIndex for matching, termsFuse for "did you mean".
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Fuse from 'fuse.js';
import { getJerseyName } from '@/lib/utils';
import { searchJerseys, buildSearchIndex } from '@/lib/search';
import { expandAliases } from '@/lib/search-aliases';
import { getDisplayName } from '@/lib/names';
import { TEAM_DICTIONARY } from '@/data/team-dictionary';
import type { Jersey } from '@/types';
import {
  FACET_KEYS, PAGE_SIZE, applyFacets, buildFacetDefs, deriveAll, emptyFilters, facetCounts, sortJerseys,
  type FacetKey, type FilterState, type SortKey,
} from './filters';

const SORTS: SortKey[] = ['newest', 'price-asc', 'price-desc', 'best'];

interface Options {
  /** path without query, e.g. /he/discover */
  basePath: string;
  pinMystery?: boolean;
  /** real best-seller ranking (from order data); enables the 'best' sort */
  bestIds?: string[];
}

function readFilters(sp: URLSearchParams): FilterState {
  const f = emptyFilters();
  for (const k of FACET_KEYS) f[k] = sp.get(k)?.split(',').filter(Boolean) ?? [];
  return f;
}

export function useListingFilters(base: Jersey[], all: Jersey[], { basePath, pinMystery = false, bestIds }: Options) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasBest = !!bestIds && bestIds.length >= 8;

  const [filters, setFilters] = useState<FilterState>(() => readFilters(new URLSearchParams(searchParams.toString())));
  const [q, setQ] = useState(() => searchParams.get('q') ?? '');
  const [sort, setSort] = useState<SortKey>(() => {
    const s = searchParams.get('sort') as SortKey | null;
    return s && SORTS.includes(s) && (s !== 'best' || hasBest) ? s : 'newest';
  });
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [debouncedQ, setDebouncedQ] = useState(q);

  // URL → state when the user navigates (e.g. header search submits a new ?q=)
  const spKey = searchParams.toString();
  const lastWritten = useRef<string | null>(null);
  useEffect(() => {
    if (lastWritten.current === spKey) return;
    const sp = new URLSearchParams(spKey);
    setFilters(readFilters(sp));
    const nq = sp.get('q') ?? '';
    setQ(nq);
    setDebouncedQ(nq);
    setVisible(PAGE_SIZE);
  }, [spKey]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 200);
    return () => clearTimeout(t);
  }, [q]);

  // state → URL
  const urlTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(() => {
      const p = new URLSearchParams();
      for (const k of FACET_KEYS) if (filters[k].length) p.set(k, filters[k].join(','));
      if (q.trim()) p.set('q', q.trim());
      if (sort !== 'newest') p.set('sort', sort);
      const qs = p.toString();
      if (qs === spKey) return;
      lastWritten.current = qs;
      router.replace(`${basePath}${qs ? `?${qs}` : ''}`, { scroll: false });
    }, 300);
    return () => clearTimeout(urlTimer.current);
  }, [filters, q, sort, basePath, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const derived = useMemo(() => deriveAll(base), [base]);
  const defs = useMemo(() => buildFacetDefs(base, derived), [base, derived]);
  const searchIndex = useMemo(() => buildSearchIndex(base), [base]);

  const termsFuse = useMemo(() => {
    const seen = new Set<string>();
    const terms: { term: string }[] = [];
    all.forEach((j) => {
      const en = getJerseyName(j, 'en');
      [en, getDisplayName(j, 'en'), j.teamName, ...j.tags, j.internationalTeam || ''].forEach((raw) => {
        const clean = raw.trim();
        if (clean.length >= 2 && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          terms.push({ term: clean });
        }
      });
    });
    // English club/nation names, so a misspelt English query still finds its team.
    TEAM_DICTIONARY.forEach(([, enName]) => {
      if (!seen.has(enName.toLowerCase())) { seen.add(enName.toLowerCase()); terms.push({ term: enName }); }
    });
    return new Fuse(terms, { keys: ['term'], threshold: 0.4, includeScore: true });
  }, [all]);

  const direct = useMemo(() => {
    const query = debouncedQ.trim();
    if (!query) return base;
    return searchJerseys(base, expandAliases(query), { index: searchIndex });
  }, [base, debouncedQ, searchIndex]);

  // "Did you mean": fuzzy suggestion only when the query itself finds nothing.
  const suggestion = useMemo(() => {
    const query = debouncedQ.trim();
    if (!query || direct.length > 0) return null;
    const hits = termsFuse.search(query);
    if (hits.length > 0 && (hits[0].score ?? 1) < 0.4 && hits[0].item.term.toLowerCase() !== query.toLowerCase()) {
      return hits[0].item.term;
    }
    return null;
  }, [debouncedQ, direct.length, termsFuse]);

  // A typo with a confident suggestion shows that suggestion's results, labelled as such.
  const corrected = useMemo(
    () => (suggestion ? searchJerseys(base, suggestion, { index: searchIndex }) : []),
    [suggestion, base, searchIndex],
  );
  const correctedTo = direct.length === 0 && corrected.length > 0 ? suggestion : null;
  const searched = correctedTo ? corrected : direct;

  const filtered = useMemo(
    () => sortJerseys(applyFacets(searched, filters, derived, defs), sort, { pinMystery, bestIds }),
    [searched, filters, derived, defs, sort, pinMystery, bestIds],
  );
  const counts = useMemo(() => facetCounts(searched, filters, derived, defs), [searched, filters, derived, defs]);

  const toggle = useCallback((key: FacetKey, id: string) => {
    setFilters((prev) => ({ ...prev, [key]: prev[key].includes(id) ? prev[key].filter((x) => x !== id) : [...prev[key], id] }));
    setVisible(PAGE_SIZE);
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(emptyFilters());
    setVisible(PAGE_SIZE);
  }, []);

  const clearAll = useCallback(() => {
    setFilters(emptyFilters());
    setQ('');
    setDebouncedQ('');
    setVisible(PAGE_SIZE);
  }, []);

  const changeSort = useCallback((s: SortKey) => { setSort(s); setVisible(PAGE_SIZE); }, []);
  const changeQuery = useCallback((v: string) => { setQ(v); setVisible(PAGE_SIZE); }, []);
  const showMore = useCallback(() => setVisible((v) => v + PAGE_SIZE), []);

  const activeCount = FACET_KEYS.reduce((n, k) => n + filters[k].length, 0);

  return {
    filters, defs, counts, toggle, clearFilters, clearAll,
    q, debouncedQ, setQuery: changeQuery, suggestion: correctedTo ? null : suggestion, correctedTo,
    sort, setSort: changeSort, hasBest,
    filtered, visibleItems: filtered.slice(0, visible), visible: Math.min(visible, filtered.length),
    hasMore: visible < filtered.length, showMore,
    activeCount, total: base.length,
  };
}

export type ListingState = ReturnType<typeof useListingFilters>;
