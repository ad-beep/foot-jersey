import { getAdminDb } from './firebase-admin';

export interface HomeReview {
  id: string;
  jerseyId: string;
  rating: number;
  text: string;
  customerName: string;
  city: string;
  createdAt: number | null;
}

/**
 * The newest verified customer reviews across all products. Only reviews an
 * admin marked verified (tied to a real order) are returned. Never padded.
 */
export async function getRecentVerifiedReviews(limit: number): Promise<HomeReview[]> {
  try {
    const db = getAdminDb();
    // Filter only — sorting in memory avoids needing a composite index.
    const snap = await db.collection('productReviews').where('verified', '==', true).limit(100).get();
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          jerseyId: String(data.jerseyId ?? ''),
          rating: Number(data.rating) || 0,
          text: String(data.text ?? ''),
          customerName: String(data.customerName ?? ''),
          city: String(data.city ?? ''),
          createdAt: data.createdAt?.toMillis?.() ?? null,
        };
      })
      .filter((r) => r.text.trim() && r.rating > 0)
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
      .slice(0, limit);
  } catch (error) {
    console.error('Failed to fetch recent reviews:', error);
    return [];
  }
}
