import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';

// firebase-admin requires the Node runtime.
export const runtime = 'nodejs';

// GET /api/orders/[id]
// Returns a single order by its Firestore document ID. The order is read with
// the Admin SDK because `orders` is admin-only under Firestore rules. The doc ID
// is a 20-char unguessable Firestore ID handed to the customer in the
// order-confirmation URL, so possession of the ID is the access check (the same
// model the confirmation page already relied on).
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  const { id } = params;
  if (!id || typeof id !== 'string' || id.length < 6) {
    return NextResponse.json({ error: 'Invalid order id' }, { status: 400 });
  }

  try {
    const snap = await getAdminDb().collection('orders').doc(id).get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }
    const data = snap.data()!;
    const ship = data.shippingInfo ?? {};
    // Only what the confirmation page shows. Phone, notes, billing address,
    // payment-provider IDs, card details and Bit sender details stay server-side
    // so a leaked confirmation link exposes as little as possible.
    const order = {
      id: snap.id,
      orderNumber: data.orderNumber ?? null,
      items: data.items ?? [],
      shippingInfo: {
        name: ship.name ?? '',
        email: ship.email ?? '',
        street: ship.street ?? '',
        city: ship.city ?? '',
        zip: ship.zip ?? '',
        country: ship.country ?? '',
      },
      paymentMethod: data.paymentMethod ?? '',
      paymentStatus: data.paymentStatus ?? '',
      subtotal: data.subtotal ?? 0,
      shipping: data.shipping ?? 0,
      discountAmount: data.discountAmount ?? 0,
      discountCode: data.discountCode ?? null,
      total: data.total ?? 0,
      currency: data.currency ?? 'ILS',
      status: data.status ?? '',
      // Serialize the createdAt Timestamp to millis so the client can format it.
      createdAt: data.createdAt?.toMillis?.() ?? null,
    };
    return NextResponse.json({ order });
  } catch (err) {
    console.error('[orders/[id]] error:', err);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
