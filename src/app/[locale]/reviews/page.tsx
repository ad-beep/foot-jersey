import type { Metadata } from 'next';
import Link from 'next/link';
import { reviewSchema } from '@/lib/schema';
import { getAggregate, getSortedReviews } from '@/data/reviews';
import { SITE_URL } from '@/lib/constants';
import type { Locale } from '@/types';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  const has = getSortedReviews().length > 0;
  return {
    title: isHe ? 'ביקורות' : 'Reviews',
    description: isHe ? 'ביקורות של לקוחות FootJersey.' : 'Reviews from FootJersey customers.',
    // An empty page is not worth indexing.
    robots: has ? undefined : { index: false, follow: true },
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/reviews`,
      languages: { en: `${SITE_URL}/en/reviews`, he: `${SITE_URL}/he/reviews` },
    },
  };
}

export default function ReviewsPage({ params }: { params: { locale: string } }) {
  const locale = (params.locale === 'he' ? 'he' : 'en') as Locale;
  const isHe = locale === 'he';
  const reviews = getSortedReviews();
  const agg = getAggregate(reviews);

  const schema = agg
    ? reviewSchema(
        'FootJersey',
        `${SITE_URL}/${locale}/reviews`,
        reviews.filter((r) => r.verified).map((r) => ({ author: r.name, reviewBody: r.text.en, ratingValue: r.rating, datePublished: r.date })),
        { ratingValue: Number(agg.avg.toFixed(1)), reviewCount: agg.count },
      )
    : null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-12">
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />}
      <h1 className="t-h1 text-text">{isHe ? 'ביקורות' : 'Reviews'}</h1>

      {reviews.length === 0 ? (
        <div className="mt-4 max-w-prose">
          <p className="t-body text-text">{isHe ? 'עוד אין כאן ביקורות.' : 'No reviews here yet.'}</p>
          <Link href={`/${locale}/discover`} className="t-label mt-6 inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'לכל החולצות' : 'All shirts'}
          </Link>
        </div>
      ) : (
        <>
          {agg && (
            <p className="t-meta text-text-muted mt-2">
              <bdi dir="ltr">{agg.avg.toFixed(1)}</bdi> {isHe ? 'מתוך 5' : 'out of 5'} · <bdi dir="ltr">{agg.count}</bdi> {isHe ? 'ביקורות מאומתות' : 'verified reviews'}
            </p>
          )}
          <ul className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.map((r) => (
              <li key={r.id} className="border-t border-border-strong pt-3">
                <p className="t-meta text-text"><bdi dir="ltr">{r.rating}/5</bdi> · <bdi>{r.jersey}</bdi></p>
                <p className="t-body text-text mt-2">{isHe && r.text.he ? r.text.he : r.text.en}</p>
                <p className="t-meta text-text-muted mt-2">
                  {r.name}{r.city ? ` · ${r.city}` : ''}{r.verified ? (isHe ? ' · רכישה מאומתת' : ' · Verified purchase') : ''}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
