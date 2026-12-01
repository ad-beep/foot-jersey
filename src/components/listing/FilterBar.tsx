'use client';

import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Chip } from './Chip';
import { FilterDrawer } from './FilterDrawer';
import type { ListingState } from './useListingFilters';
import type { FacetKey, SortKey } from './filters';

interface Props {
  state: ListingState;
  locale: 'he' | 'en';
  /** which facet gets quick chips in the scrolling row */
  quick?: FacetKey;
  hide?: FacetKey[];
}

const SORT_LABELS: Record<SortKey, { he: string; en: string }> = {
  newest: { he: 'חדש', en: 'New' },
  'price-asc': { he: 'מחיר ↑', en: 'Price ↑' },
  'price-desc': { he: 'מחיר ↓', en: 'Price ↓' },
  best: { he: 'הנמכרים', en: 'Best-selling' },
};

export function FilterBar({ state, locale, quick = 'leagues', hide = [] }: Props) {
  const isHe = locale === 'he';
  const [open, setOpen] = useState(false);
  const sorts: SortKey[] = state.hasBest ? ['newest', 'best', 'price-asc', 'price-desc'] : ['newest', 'price-asc', 'price-desc'];
  const quickOpts = state.defs[quick].filter((o) => (state.counts[quick][o.id] ?? 0) > 0 || state.filters[quick].includes(o.id));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="t-label shrink-0 inline-flex items-center gap-2 h-11 px-3 bg-bg border border-border-strong text-text hover:bg-surface"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          {isHe ? 'מסננים' : 'Filters'}
          {state.activeCount > 0 && <> · <bdi dir="ltr" className="tabular-nums">{state.activeCount}</bdi></>}
        </button>
        {!hide.includes(quick) && quickOpts.map((o) => (
          <Chip
            key={o.id}
            selected={state.filters[quick].includes(o.id)}
            onClick={() => state.toggle(quick, o.id)}
          >
            <bdi>{isHe ? o.he : o.en}</bdi>
          </Chip>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0" role="radiogroup" aria-label={isHe ? 'מיון' : 'Sort'}>
        {sorts.map((s) => (
          <Chip key={s} selected={state.sort === s} role="radio" aria-checked={state.sort === s} aria-pressed={undefined} onClick={() => state.setSort(s)}>
            {isHe ? SORT_LABELS[s].he : SORT_LABELS[s].en}
          </Chip>
        ))}
      </div>

      <FilterDrawer state={state} locale={locale} open={open} onOpenChange={setOpen} hide={hide} />
    </div>
  );
}

export function AppliedFilters({ state, locale }: { state: ListingState; locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const chips = (Object.keys(state.filters) as FacetKey[]).flatMap((k) =>
    state.filters[k].map((id) => {
      const o = state.defs[k].find((x) => x.id === id);
      return { k, id, label: o ? (isHe ? o.he : o.en) : id };
    }),
  );
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label={isHe ? 'מסננים פעילים' : 'Active filters'}>
      {chips.map((c) => (
        <button
          type="button"
          key={`${c.k}:${c.id}`}
          onClick={() => state.toggle(c.k, c.id)}
          className="t-meta inline-flex items-center gap-1 h-11 ps-3 pe-2 bg-surface text-text hover:bg-border"
          aria-label={isHe ? `הסרת המסנן ${c.label}` : `Remove filter ${c.label}`}
        >
          <bdi>{c.label}</bdi>
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      ))}
      <button type="button" onClick={state.clearFilters} className="t-meta h-11 px-2 text-text underline underline-offset-4 hover:no-underline">
        {isHe ? 'ניקוי הכל' : 'Clear all'}
      </button>
    </div>
  );
}
