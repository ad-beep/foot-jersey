/**
 * Hand-entered customer reviews (for reviews collected outside the site,
 * e.g. a WhatsApp message the customer agreed to publish).
 *
 * Only add a review here if it is real. `source` must say where it came from
 * so it can be checked. Product pages read verified reviews from
 * /api/reviews (Firestore), not from this file.
 */
export interface Review {
  id: string;
  name: string;
  city: string;
  jersey: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: { en: string; he?: string };
  date: string; // ISO date
  verified: boolean; // matched to a real order
  source: string; // where this review came from, e.g. "WhatsApp, order #1234"
  avatarInitials: string;
  product?: 'mystery-box';
}

// TODO(owner): add real reviews only. Empty means the site shows "no reviews yet".
export const REVIEWS: Review[] = [];

/** Average and count over verified reviews only; null when there are none. */
export function getAggregate(reviews: { rating: number; verified?: boolean }[]): { avg: number; count: number } | null {
  const real = reviews.filter((r) => r.verified === true && r.rating > 0);
  if (!real.length) return null;
  return { avg: real.reduce((s, r) => s + r.rating, 0) / real.length, count: real.length };
}

export function getSortedReviews(): Review[] {
  return [...REVIEWS].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
