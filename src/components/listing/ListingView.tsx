'use client';

import { whatsappUrl } from '@/config/store';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

import Link from 'next/link';
import { X } from 'lucide-react';
import { ProductWall } from './ProductWall';
import { FilterBar, AppliedFilters } from './FilterBar';
import type { ListingState } from './useListingFilters';
import type { FacetKey } from './filters';

interface Props {
  state: ListingState;
  locale: 'he' | 'en';
  title: string;
  description?: string;
  crumbs: { label: string; href?: string }[];
  /** "Showing X of Y" (discover) or "N shirts" (category) */
  countStyle: 'of' | 'n';
  quick?: FacetKey;
  hide?: FacetKey[];
}

export function ListingView({ state, locale, title, description, crumbs, countStyle, quick, hide }: Props) {
  const isHe = locale === 'he';
  const n = state.filtered.length;
  const q = state.debouncedQ.trim();

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
      <nav aria-label={isHe ? 'פירורי לחם' : 'Breadcrumb'} className="t-meta text-text-muted mb-3">
        <ol className="flex flex-wrap items-center gap-1">
          {crumbs.map((c, i) => (
            <li key={i} className="flex items-center gap-1">
              {i > 0 && <span aria-hidden="true">/</span>}
              {c.href ? (
                <Link href={c.href} className="text-text-muted underline-offset-4 hover:underline hover:text-text">{c.label}</Link>
              ) : (
                <span aria-current="page" className="text-text">{c.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <h1 className="t-h1 text-text">{title}</h1>
      {description && <p className="t-body text-text-muted mt-2 max-w-prose">{description}</p>}

      <div className="mt-6">
        <FilterBar state={state} locale={locale} quick={quick} hide={hide} />
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {q && (
          <div>
            <button
              type="button"
              onClick={() => state.setQuery('')}
              className="t-meta inline-flex items-center gap-1 h-11 ps-3 pe-2 bg-surface text-text hover:bg-border"
              aria-label={isHe ? `הסרת החיפוש ${q}` : `Remove search ${q}`}
            >
              {isHe ? 'חיפוש: ' : 'Search: '}<bdi>{q}</bdi>
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
        {state.correctedTo && (
          <p className="t-body text-text">
            {isHe
              ? <>אין תוצאות ל״<bdi>{q}</bdi>״. מציג תוצאות ל״<bdi>{state.correctedTo}</bdi>״.</>
              : <>No results for &ldquo;<bdi>{q}</bdi>&rdquo;. Showing results for &ldquo;<bdi>{state.correctedTo}</bdi>&rdquo;.</>}
          </p>
        )}
        <AppliedFilters state={state} locale={locale} />
        <p className="t-meta text-text-muted" role="status" aria-live="polite">
          {countStyle === 'of'
            ? isHe
              ? <>מציג <bdi dir="ltr">{state.visible}</bdi> מתוך <bdi dir="ltr">{n}</bdi></>
              : <>Showing <bdi dir="ltr">{state.visible}</bdi> of <bdi dir="ltr">{n}</bdi></>
            : isHe
              ? <><bdi dir="ltr">{n}</bdi> חולצות</>
              : <><bdi dir="ltr">{n}</bdi> shirts</>}
        </p>
      </div>

      <div className="mt-6">
        {n === 0 ? (
          <div className="py-12 max-w-prose">
            <p className="t-h2 text-text">
              {q
                ? isHe ? <>אין תוצאות ל״<bdi>{q}</bdi>״.</> : <>No results for &ldquo;<bdi>{q}</bdi>&rdquo;.</>
                : isHe ? 'אין חולצות שמתאימות למסננים.' : 'No shirts match these filters.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {state.suggestion && (
                <button
                  type="button"
                  onClick={() => state.setQuery(state.suggestion!)}
                  className="t-body h-11 text-text underline underline-offset-4 hover:no-underline"
                >
                  {isHe ? <>התכוונתם ל<bdi>{state.suggestion}</bdi>?</> : <>Did you mean <bdi>{state.suggestion}</bdi>?</>}
                </button>
              )}
              <button
                type="button"
                onClick={state.clearAll}
                className="t-label h-12 px-6 bg-bg border border-border-strong text-text hover:bg-surface"
              >
                {isHe ? 'ניקוי מסננים' : 'Clear filters'}
              </button>
              {q && (
                <a
                  href={whatsappUrl(isHe ? `היי, חיפשתי "${q}" ולא מצאתי. אפשר לבדוק?` : `Hi, I searched for "${q}" and could not find it. Can you check?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="t-label inline-flex items-center gap-2 h-11 text-text underline underline-offset-4 hover:no-underline"
                >
                  <WhatsAppIcon className="w-5 h-5" />
                  {isHe ? 'לא מצאתם? נבדוק בשבילכם בוואטסאפ' : "Can't find it? Ask us on WhatsApp"}
                </a>
              )}
            </div>
          </div>
        ) : (
          <>
            <ProductWall jerseys={state.visibleItems} />
            {state.hasMore && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={state.showMore}
                  className="t-label h-12 px-6 bg-bg border border-border-strong text-text hover:bg-surface"
                >
                  {(() => {
                    const k = Math.min(24, n - state.visible);
                    return isHe ? <>הצגת עוד <bdi dir="ltr">{k}</bdi></> : <>Show <bdi dir="ltr">{k}</bdi> more</>;
                  })()}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
