'use client';

// Server-rendered stand-in for a listing page.
//
// The interactive listing reads filters from the URL (useSearchParams), which
// makes Next.js skip it during server rendering on static pages. Without this
// fallback the HTML had no heading and no product links, so crawlers that don't
// run JavaScript (most AI crawlers) saw an empty shop. This renders the same
// first screen as the default, unfiltered listing, plus plain links to every
// other shirt, and is replaced by the interactive version once JS loads.
import Link from 'next/link';
import { ProductWall } from './ProductWall';
import { PAGE_SIZE, sortJerseys } from './filters';
import { getDisplayName } from '@/lib/names';
import type { Jersey } from '@/types';

interface Props {
  locale: 'he' | 'en';
  title: string;
  description?: string;
  crumbs: { label: string; href?: string }[];
  jerseys: Jersey[];
  pinMystery?: boolean;
}

export function ListingFallback({ locale, title, description, crumbs, jerseys, pinMystery = false }: Props) {
  const isHe = locale === 'he';
  const sorted = sortJerseys(jerseys, 'newest', { pinMystery });
  const first = sorted.slice(0, PAGE_SIZE);
  const rest = sorted.slice(PAGE_SIZE);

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

      {/* Holds the filter bar's space so the grid doesn't jump when it loads. */}
      <div className="mt-6 h-11" aria-hidden="true" />
      <p className="t-meta text-text-muted mt-4">
        {isHe ? <><bdi dir="ltr">{sorted.length}</bdi> חולצות</> : <><bdi dir="ltr">{sorted.length}</bdi> shirts</>}
      </p>

      <ProductWall jerseys={first} className="mt-4" />

      {rest.length > 0 && (
        <section className="mt-12">
          <h2 className="t-h2 text-text mb-4">{isHe ? 'עוד חולצות' : 'More shirts'}</h2>
          <ul className="columns-1 sm:columns-2 lg:columns-3 gap-6 t-meta">
            {rest.map((j) => (
              <li key={j.id} className="break-inside-avoid py-1">
                <Link href={`/${locale}/product/${j.id}`} className="text-text-muted hover:text-text underline-offset-4 hover:underline">
                  {getDisplayName(j, locale)} · ₪{j.price}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
