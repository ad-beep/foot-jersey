import Link from 'next/link';
import type { HomeReview } from '@/lib/recent-reviews';

// Real, verified reviews only. With none, the section isn't rendered at all.
export function HomeReviews({ locale, reviews }: { locale: 'he' | 'en'; reviews: HomeReview[] }) {
  if (reviews.length === 0) return null;
  const isHe = locale === 'he';
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;

  return (
    <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-12 md:pt-16" aria-labelledby="rv-heading">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="rv-heading" className="t-h1 text-text">{isHe ? 'מה לקוחות כתבו' : 'What customers wrote'}</h2>
        <Link href={`/${locale}/reviews`} className="t-meta text-text underline underline-offset-4 hover:no-underline">
          {isHe ? 'לכל הביקורות' : 'All reviews'}
        </Link>
      </div>
      <p className="t-meta text-text-muted mt-2">
        <bdi dir="ltr">{avg.toFixed(1)}</bdi> {isHe ? 'מתוך 5 ·' : 'out of 5 ·'} <bdi dir="ltr">{reviews.length}</bdi> {isHe ? 'ביקורות מאומתות' : 'verified reviews'}
      </p>

      <ul className="mt-6 flex gap-3 lg:gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
        {reviews.map((r) => (
          <li key={r.id} className="shrink-0 w-[80%] sm:w-[46%] lg:w-[calc(33.333%-11px)] snap-start border border-border p-5 flex flex-col">
            <p className="t-label text-text" aria-label={isHe ? `${r.rating} מתוך 5` : `${r.rating} out of 5`}>
              <span aria-hidden="true">{'★'.repeat(r.rating)}<span className="text-border">{'★'.repeat(5 - r.rating)}</span></span>
            </p>
            <p className="t-body text-text mt-3 line-clamp-5 flex-1">{r.text}</p>
            <p className="t-meta text-text-muted mt-4">
              <bdi>{r.customerName}</bdi>{r.city ? <> · <bdi>{r.city}</bdi></> : null}
              {' · '}
              <Link href={`/${locale}/product/${r.jerseyId}`} className="underline underline-offset-4 hover:no-underline">
                {isHe ? 'החולצה' : 'The shirt'}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
