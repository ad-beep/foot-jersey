'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { ReviewForm } from './ReviewForm';

export interface RealReview {
  id: string;
  jerseyId: string;
  rating: number;
  text: string;
  customerName: string;
  city: string;
  orderNumber: string | null;
  verified: boolean;
  createdAt: number | null;
}

/** Verified reviews for one product from /api/reviews. Nothing invented, nothing padded. */
export function useProductReviews(jerseyId: string) {
  const [reviews, setReviews] = useState<RealReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/reviews?jerseyId=${encodeURIComponent(jerseyId)}`)
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const list: RealReview[] = Array.isArray(d.reviews) ? d.reviews : [];
        setReviews(list.filter((r) => r.verified === true));
      })
      .catch(() => { if (!cancelled) setReviews([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [jerseyId, tick]);
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + (r.rating || 0), 0) / count : null;
  return { reviews, loading, count, avg, refresh: () => setTick((n) => n + 1) };
}

function formatDate(ms: number | null, isHe: boolean): string {
  if (!ms) return '';
  return new Date(ms).toLocaleDateString(isHe ? 'he-IL' : 'en-GB', { month: 'long', year: 'numeric' });
}

interface ReviewListProps {
  jerseyId: string;
  jerseyName: string;
  data: ReturnType<typeof useProductReviews>;
}

export function ReviewList({ jerseyId, jerseyName, data }: ReviewListProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const [formOpen, setFormOpen] = useState(false);
  const { reviews, loading, count, avg } = data;

  return (
    <section id="reviews" className="py-8 md:py-12 border-t border-border scroll-mt-24" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="t-h2 text-text">{isHe ? 'ביקורות' : 'Reviews'}</h2>

      {!loading && count === 0 && (
        <p className="t-body text-text mt-2">{isHe ? 'עדיין אין ביקורות על החולצה הזו.' : 'No reviews of this shirt yet.'}</p>
      )}
      {count > 0 && avg !== null && (
        <p className="t-meta text-text-muted mt-2">
          <bdi dir="ltr">{avg.toFixed(1)}</bdi> {isHe ? 'מתוך 5' : 'out of 5'} · <bdi dir="ltr">{count}</bdi> {isHe ? (count === 1 ? 'ביקורת' : 'ביקורות') : count === 1 ? 'review' : 'reviews'}
        </p>
      )}

      {count > 0 && (
        <ul className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 6).map((r) => (
            <li key={r.id} className="border-t border-border-strong pt-3">
              <p className="t-meta text-text">
                <bdi dir="ltr">{r.rating}/5</bdi>
                {r.createdAt ? <> · {formatDate(r.createdAt, isHe)}</> : null}
              </p>
              <p className="t-body text-text mt-2">{r.text}</p>
              <p className="t-meta text-text-muted mt-2">
                {r.customerName}{r.city ? ` · ${r.city}` : ''} · {isHe ? 'רכישה מאומתת' : 'Verified purchase'}
              </p>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setFormOpen(true)}
        className="t-label mt-4 inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline"
      >
        {isHe ? 'קניתם? כתבו ביקורת' : 'Bought it? Write a review'}
      </button>

      <ReviewForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        jerseyId={jerseyId}
        jerseyName={jerseyName}
        onSubmitted={data.refresh}
      />
    </section>
  );
}
