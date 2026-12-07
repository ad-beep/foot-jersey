'use client';

import { useState, useEffect, useRef, useCallback, useMemo, useId } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Search, X } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { getJerseyName } from '@/lib/utils';
import { getDisplayName } from '@/lib/names';
import { Price } from '@/components/ui/price';
import { searchJerseys, jerseyMatchesQuery } from '@/lib/search';
import type { Jersey } from '@/types';

// ─── Recent searches helpers ────────────────────────────────────────────────

const RECENT_KEY = 'fj-recent-searches';
const MAX_RECENT = 5;

function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveRecentSearch(query: string) {
  const q = query.trim();
  if (!q) return;
  const list = getRecentSearches().filter((s) => s !== q);
  list.unshift(q);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
}

function clearRecentSearches() {
  localStorage.removeItem(RECENT_KEY);
}

// ─── Fuzzy matching ─────────────────────────────────────────────────────────

/** Levenshtein distance between two strings */
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  let curr = new Array(n + 1);

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,       // deletion
        curr[j - 1] + 1,   // insertion
        prev[j - 1] + cost, // substitution
      );
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

// ─── Search matching ────────────────────────────────────────────────────────
// Delegates to the shared search engine (src/lib/search.ts) so the header
// dropdown, /discover and /search all agree on what "matches" means: every
// query token must match (AND), not any single word.

function matchesQuery(jersey: Jersey, q: string, _locale?: 'en' | 'he'): boolean {
  return jerseyMatchesQuery(jersey, q);
}

/** Collect all unique team names from jerseys for "did you mean" suggestions */
function buildTeamIndex(jerseys: Jersey[], locale: 'en' | 'he'): string[] {
  const names = new Set<string>();
  for (const j of jerseys) {
    names.add(getJerseyName(j, locale));
    names.add(getJerseyName(j, locale === 'he' ? 'en' : 'he'));
    names.add(j.teamName);
  }
  return Array.from(names).filter((n) => n.length > 0);
}

/** Find the best "did you mean" suggestion for a query */
function findSuggestion(query: string, teamNames: string[]): string | null {
  const q = query.toLowerCase();
  let bestName = '';
  let bestDist = Infinity;

  for (const name of teamNames) {
    const lower = name.toLowerCase();
    // Skip exact matches
    if (lower.includes(q)) return null;

    // Check distance against each word
    const words = lower.split(/\s+/);
    for (const word of words) {
      const dist = levenshtein(q, word);
      if (dist < bestDist && dist <= Math.max(2, Math.floor(q.length / 2))) {
        bestDist = dist;
        bestName = name;
      }
    }

    // Also check full name distance
    const fullDist = levenshtein(q, lower);
    if (fullDist < bestDist && fullDist <= Math.max(2, Math.floor(q.length / 2))) {
      bestDist = fullDist;
      bestName = name;
    }
  }

  return bestDist > 0 && bestName ? bestName : null;
}

// One fetch per page load, shared by the mobile and desktop instances.
let productsPromise: Promise<Jersey[]> | null = null;
function loadProducts(): Promise<Jersey[]> {
  if (!productsPromise) {
    productsPromise = fetch('/api/products')
      .then((r) => r.json())
      .then((json) => (json.data ?? []) as Jersey[])
      .catch(() => {
        productsPromise = null;
        return [];
      });
  }
  return productsPromise;
}

// ─── Component ──────────────────────────────────────────────────────────────

interface SearchBarProps {
  className?: string;
  /** Kept for callers; no behaviour change (mobile search is always visible). */
  mobile?: boolean;
  /** Focus the input on mount. Default false. */
  autoFocus?: boolean;
  onClose?: () => void;
  inputId?: string;
}

export function SearchBar({ className, autoFocus = false, onClose, inputId }: SearchBarProps) {
  const { locale } = useLocale();
  const router = useRouter();
  const isHe = locale === 'he';
  const uid = useId().replace(/:/g, '');
  const listId = `search-dropdown-${uid}`;
  const optId = (i: number) => `search-result-${uid}-${i}`;

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [jerseys, setJerseys] = useState<Jersey[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fetchedRef = useRef(false);

  // Load the catalogue (~550 KB) only when the shopper reaches for search:
  // hovering, focusing or typing. Fetching it on every page load made every
  // visitor download and parse it, and was the main cause of a slow first load.
  const ensureLoaded = useCallback(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    loadProducts()
      .then((data) => setJerseys(data))
      .catch(() => { fetchedRef.current = false; });
  }, []);
  useEffect(() => {
    if (autoFocus) ensureLoaded();
  }, [autoFocus, ensureLoaded]);

  // Load recent searches
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  // Debounce query
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  // Reset active index when results change
  useEffect(() => { setActiveIndex(-1); }, [debouncedQuery]);

  // Click outside to close
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Opt-in autofocus only (never on mobile page load)
  useEffect(() => {
    if (autoFocus && inputRef.current) inputRef.current.focus();
  }, [autoFocus]);

  // Filter + rank results (exact team matches first)
  const results = useMemo(() => {
    if (debouncedQuery.length < 2) return [];
    return searchJerseys(jerseys, debouncedQuery);
  }, [debouncedQuery, jerseys]);

  // "Did you mean?" suggestion (only when no results from exact match)
  const suggestion = useMemo(() => {
    if (debouncedQuery.length < 3 || results.length > 0) return null;
    const teamNames = buildTeamIndex(jerseys, locale);
    return findSuggestion(debouncedQuery, teamNames);
  }, [debouncedQuery, results.length, jerseys, locale]);

  const topResults = results.slice(0, 5);
  const showDropdown = focused && (debouncedQuery.length >= 2 || (query.length === 0 && recentSearches.length > 0));

  const navigateToProduct = useCallback((id: string) => {
    setFocused(false);
    setQuery('');
    if (onClose) onClose();
    router.push(`/${locale}/product/${id}`);
  }, [locale, router, onClose]);

  const navigateToSearch = useCallback((q?: string) => {
    const searchQ = q ?? query.trim();
    if (!searchQ) return;
    saveRecentSearch(searchQ);
    setFocused(false);
    setQuery('');
    if (onClose) onClose();
    router.push(`/${locale}/discover?q=${encodeURIComponent(searchQ)}`);
  }, [locale, router, query, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && activeIndex < topResults.length) {
      navigateToProduct(topResults[activeIndex].id);
    } else {
      navigateToSearch();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setFocused(false);
      if (onClose) onClose();
      return;
    }
    if (!showDropdown || debouncedQuery.length < 2) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, topResults.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, -1));
    }
  };

  const handleClearRecent = () => {
    clearRecentSearches();
    setRecentSearches([]);
  };

  const handleRecentClick = (q: string) => {
    setQuery(q);
    setDebouncedQuery(q);
  };

  const handleSuggestionClick = (s: string) => {
    setQuery(s);
    setDebouncedQuery(s);
  };

  const placeholder = isHe ? 'קבוצה, נבחרת או עונה' : 'Team, nation or season';

  return (
    <div ref={containerRef} className={`relative ${className ?? ''}`}>
      <form onSubmit={handleSubmit} action={`/${locale}/discover`} method="get" role="search">
        <div className="relative">
          <Search
            className="absolute top-1/2 -translate-y-1/2 start-3 w-5 h-5 pointer-events-none text-text-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => { ensureLoaded(); setQuery(e.target.value); }}
            onFocus={() => { ensureLoaded(); setFocused(true); }}
            onPointerEnter={ensureLoaded}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="t-body w-full h-11 ps-10 pe-10 bg-surface text-text placeholder:text-text-muted border border-transparent focus-visible:border-border-strong"
            role="combobox"
            aria-expanded={showDropdown}
            aria-haspopup="listbox"
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? optId(activeIndex) : undefined}
            aria-label={isHe ? 'חיפוש חולצות' : 'Search shirts'}
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(''); setDebouncedQuery(''); inputRef.current?.focus(); }}
              className="absolute top-1/2 -translate-y-1/2 end-0 w-11 h-11 flex items-center justify-center text-text-muted hover:text-text"
              aria-label={isHe ? 'ניקוי' : 'Clear'}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>

      {showDropdown && (
        <div
          id={listId}
          className="absolute top-full mt-1 inset-x-0 z-50 bg-bg border border-border-strong"
          role="listbox"
          aria-label={isHe ? 'תוצאות חיפוש' : 'Search results'}
        >
          {query.length === 0 && recentSearches.length > 0 && (
            <div className="p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="t-meta text-text-muted">{isHe ? 'חיפושים אחרונים' : 'Recent searches'}</span>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="t-meta h-11 px-2 -me-2 text-text underline underline-offset-4 hover:no-underline"
                >
                  {isHe ? 'ניקוי' : 'Clear'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((q) => (
                  <button
                    type="button"
                    key={q}
                    onClick={() => handleRecentClick(q)}
                    className="t-label h-11 px-3 border border-border bg-bg text-text hover:bg-surface"
                  >
                    <bdi>{q}</bdi>
                  </button>
                ))}
              </div>
            </div>
          )}

          {debouncedQuery.length >= 2 && (
            <>
              {topResults.length > 0 ? (
                <div className="max-h-[360px] overflow-y-auto">
                  {topResults.map((jersey, i) => {
                    const displayName = getDisplayName(jersey, locale);
                    return (
                      <button
                        type="button"
                        key={jersey.id}
                        id={optId(i)}
                        role="option"
                        aria-selected={i === activeIndex}
                        onClick={() => navigateToProduct(jersey.id)}
                        className="w-full flex items-center gap-3 px-3 py-2 text-start hover:bg-surface aria-selected:bg-surface"
                      >
                        <div className="relative shrink-0 w-12 h-[60px] bg-surface overflow-hidden">
                          {jersey.imageUrl && (
                            <Image
                              src={jersey.imageUrl}
                              alt=""
                              fill
                              sizes="48px"
                              className="object-contain p-[4%] mix-blend-multiply"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="t-title text-text truncate">{displayName}</p>
                          {jersey.season && (
                            <p className="t-meta text-text-muted"><bdi dir="ltr">{jersey.season}</bdi></p>
                          )}
                        </div>
                        <Price value={jersey.price} size="t-price" className="shrink-0 text-text" />
                      </button>
                    );
                  })}

                  {results.length > 5 && (
                    <button
                      type="button"
                      onClick={() => navigateToSearch()}
                      className="t-label w-full h-12 px-3 text-start text-text underline underline-offset-4 border-t border-border hover:bg-surface"
                    >
                      {isHe ? `כל ${results.length} התוצאות` : `All ${results.length} results`}
                    </button>
                  )}
                </div>
              ) : (
                <div className="px-4 py-6">
                  <p className="t-body text-text">
                    {isHe
                      ? <>אין תוצאות ל״<bdi>{debouncedQuery}</bdi>״.</>
                      : <>No results for &ldquo;<bdi>{debouncedQuery}</bdi>&rdquo;.</>}
                  </p>
                  {suggestion ? (
                    <button
                      type="button"
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="t-body mt-2 h-11 text-text underline underline-offset-4 hover:no-underline"
                    >
                      {isHe ? <>התכוונתם ל<bdi>{suggestion}</bdi>?</> : <>Did you mean <bdi>{suggestion}</bdi>?</>}
                    </button>
                  ) : (
                    <p className="t-meta mt-1 text-text-muted">
                      {isHe ? 'נסו שם של קבוצה או נבחרת.' : 'Try a club or nation name.'}
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export { saveRecentSearch, matchesQuery, findSuggestion, buildTeamIndex };
