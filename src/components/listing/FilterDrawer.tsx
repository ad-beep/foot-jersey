'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Chip } from './Chip';
import type { ListingState } from './useListingFilters';
import type { FacetKey } from './filters';

const SECTIONS: { key: FacetKey; he: string; en: string }[] = [
  { key: 'sizes', he: 'מידה', en: 'Size' },
  { key: 'leagues', he: 'ליגה או נבחרת', en: 'League or nation' },
  { key: 'kit', he: 'סוג חולצה', en: 'Kit type' },
  { key: 'collections', he: 'קולקציה', en: 'Collection' },
  { key: 'season', he: 'עונה', en: 'Season' },
  { key: 'price', he: 'מחיר', en: 'Price' },
];

interface Props {
  state: ListingState;
  locale: 'he' | 'en';
  open: boolean;
  onOpenChange: (v: boolean) => void;
  /** facets to leave out (e.g. leagues on a league page) */
  hide?: FacetKey[];
}

export function FilterDrawer({ state, locale, open, onOpenChange, hide = [] }: Props) {
  const isHe = locale === 'he';
  const n = state.filtered.length;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[90] bg-[var(--scrim)]" />
        <Dialog.Content
          dir={isHe ? 'rtl' : 'ltr'}
          className="fixed inset-x-0 bottom-0 z-[91] max-h-[88vh] flex flex-col bg-bg border-t border-border-strong md:inset-x-auto md:end-0 md:top-0 md:bottom-0 md:max-h-none md:w-[420px] md:border-t-0 md:border-s"
        >
          <div className="flex items-center justify-between px-4 h-14 border-b border-border shrink-0">
            <Dialog.Title className="t-h2 text-text">{isHe ? 'מסננים' : 'Filters'}</Dialog.Title>
            <Dialog.Close className="w-11 h-11 -me-3 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
              <X className="w-5 h-5" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            {isHe ? 'אפשר לבחור כמה אפשרויות בכל קבוצה.' : 'You can pick several options in each group.'}
          </Dialog.Description>

          <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-6">
            {SECTIONS.filter((s) => !hide.includes(s.key)).map((s) => {
              const opts = state.defs[s.key];
              const counts = state.counts[s.key];
              const live = opts.filter((o) => (counts[o.id] ?? 0) > 0 || state.filters[s.key].includes(o.id));
              if (live.length < 2 && !state.filters[s.key].length) return null;
              return (
                <fieldset key={s.key}>
                  <legend className="t-label text-text mb-2">{isHe ? s.he : s.en}</legend>
                  <div className="flex flex-wrap gap-2">
                    {live.map((o) => (
                      <Chip
                        key={o.id}
                        selected={state.filters[s.key].includes(o.id)}
                        count={counts[o.id] ?? 0}
                        onClick={() => state.toggle(s.key, o.id)}
                      >
                        <bdi>{isHe ? o.he : o.en}</bdi>
                      </Chip>
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <div className="shrink-0 grid grid-cols-[2fr_1fr] gap-2 p-4 border-t border-border" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
            <Dialog.Close className="t-label h-12 bg-inverse text-on-inverse hover:underline underline-offset-4">
              {isHe ? <>הצגת <bdi dir="ltr">{n}</bdi> חולצות</> : <>Show <bdi dir="ltr">{n}</bdi> shirts</>}
            </Dialog.Close>
            <button
              type="button"
              onClick={state.clearFilters}
              className="t-label h-12 bg-bg border border-border-strong text-text hover:bg-surface"
            >
              {isHe ? 'ניקוי' : 'Clear'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
