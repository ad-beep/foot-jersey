import { getAdminDb } from './firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Running per-jersey sold-quantity counters, used to power the "Most Wanted"
// homepage carousel. Only counts orders that were actually paid: PayPal/card
// orders increment at creation (already captured by then), BIT orders
// increment on admin approval (see approve-bit/route.ts). Cancelled orders
// are not decremented — out of scope for now, counts are a ranking signal,
// not a financial ledger.
const COLLECTION = 'productSales';

export async function incrementProductSales(
  items: { jerseyId: string; quantity: number }[],
): Promise<void> {
  try {
    const db = getAdminDb();
    const batch = db.batch();
    let any = false;
    for (const item of items) {
      if (!item.jerseyId || !item.quantity) continue;
      const ref = db.collection(COLLECTION).doc(item.jerseyId);
      batch.set(ref, { count: FieldValue.increment(item.quantity) }, { merge: true });
      any = true;
    }
    if (any) await batch.commit();
  } catch (error) {
    console.error('Failed to increment product sales:', error);
  }
}

export async function getTopSellingJerseyIds(limit: number): Promise<string[]> {
  try {
    const db = getAdminDb();
    const snap = await db.collection(COLLECTION).orderBy('count', 'desc').limit(limit).get();
    return snap.docs.map((d) => d.id);
  } catch (error) {
    console.error('Failed to fetch top-selling jerseys:', error);
    return [];
  }
}
