import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase-admin';
import { verifyWebhookSignature } from '@/lib/paypal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// PayPal → FootJersey webhook. Register this URL in the PayPal developer
// dashboard for PAYMENT.CAPTURE.COMPLETED, PAYMENT.CAPTURE.REFUNDED,
// PAYMENT.CAPTURE.REVERSED and PAYMENT.CAPTURE.DENIED, then put the webhook's
// id in PAYPAL_WEBHOOK_ID. Without that env var every delivery is rejected.
//
// What it does: asynchronous reconciliation. If the browser closed between
// capture and order creation, the capture still lands in capturedPayments
// (so it shows up under orphaned payments in the admin). Refunds and
// chargebacks made outside the admin (PayPal dashboard, disputes) are written
// back onto the order.

type PPEvent = {
  id: string;
  event_type: string;
  resource?: {
    id?: string;
    status?: string;
    amount?: { value?: string; currency_code?: string };
    supplementary_data?: { related_ids?: { order_id?: string } };
    links?: { rel?: string; href?: string }[];
  };
};

async function findOrderByPayPalOrderId(paypalOrderId: string) {
  const snap = await getAdminDb().collection('orders').where('paypalOrderId', '==', paypalOrderId).limit(1).get();
  return snap.empty ? null : snap.docs[0];
}

export async function POST(req: NextRequest) {
  if (!process.env.PAYPAL_WEBHOOK_ID?.trim()) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }
  let event: PPEvent;
  try {
    event = await req.json();
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 });
  }
  const genuine = await verifyWebhookSignature(req.headers, event).catch(() => false);
  if (!genuine) return NextResponse.json({ error: 'invalid signature' }, { status: 401 });

  const db = getAdminDb();
  // Idempotency: PayPal retries deliveries; process each event id once.
  const seenRef = db.collection('paypalWebhookEvents').doc(event.id);
  const fresh = await db.runTransaction(async (tx) => {
    const s = await tx.get(seenRef);
    if (s.exists) return false;
    tx.set(seenRef, { type: event.event_type, receivedAt: FieldValue.serverTimestamp() });
    return true;
  });
  if (!fresh) return NextResponse.json({ ok: true, duplicate: true });

  const r = event.resource || {};
  const amount = r.amount?.value ? parseFloat(r.amount.value) : null;

  try {
    switch (event.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED': {
        const paypalOrderId = r.supplementary_data?.related_ids?.order_id;
        if (!paypalOrderId) break;
        const capRef = db.collection('capturedPayments').doc(paypalOrderId);
        await db.runTransaction(async (tx) => {
          const s = await tx.get(capRef);
          if (s.exists) {
            tx.update(capRef, { webhookConfirmedAt: FieldValue.serverTimestamp(), captureId: s.data()?.captureId || r.id });
          } else {
            // Checkout never told us about this capture. Record it so it shows
            // up as an orphaned payment for the admin to fulfil or refund.
            tx.set(capRef, {
              paypalOrderId,
              captureId: r.id || null,
              capturedAmount: amount,
              status: 'captured',
              orderCreated: false,
              capturedAt: FieldValue.serverTimestamp(),
              recoveredViaWebhook: true,
            });
          }
        });
        break;
      }
      case 'PAYMENT.CAPTURE.REFUNDED':
      case 'PAYMENT.CAPTURE.REVERSED': {
        // For refund events the resource is the refund; its "up" link points at the capture.
        const captureHref = r.links?.find((l) => l.rel === 'up')?.href || '';
        const captureId = captureHref.split('/').pop() || '';
        const capSnap = captureId
          ? await db.collection('capturedPayments').where('captureId', '==', captureId).limit(1).get()
          : null;
        const paypalOrderId = capSnap && !capSnap.empty ? capSnap.docs[0].id : r.supplementary_data?.related_ids?.order_id;
        const orderDoc = paypalOrderId ? await findOrderByPayPalOrderId(paypalOrderId) : null;
        if (!orderDoc) break;
        const refunds = (orderDoc.data().refunds || []) as { refundId?: string }[];
        if (refunds.some((x) => x.refundId === r.id)) break; // already recorded by /api/admin/refund
        const refunded = Number(orderDoc.data().refundedAmount || 0) + (amount || 0);
        const total = Number(orderDoc.data().total || 0);
        await orderDoc.ref.update({
          refundedAmount: refunded,
          refundStatus: event.event_type === 'PAYMENT.CAPTURE.REVERSED' ? 'reversed' : refunded >= total - 0.01 ? 'refunded' : 'partially_refunded',
          refunds: FieldValue.arrayUnion({ refundId: r.id, amount, by: 'paypal-webhook', type: event.event_type, at: new Date().toISOString() }),
        });
        // Chargebacks are flagged on the order so they stand out in the admin.
        if (event.event_type === 'PAYMENT.CAPTURE.REVERSED') {
          await orderDoc.ref.update({ needsAttention: FieldValue.arrayUnion('chargeback') });
        }
        break;
      }
      case 'PAYMENT.CAPTURE.DENIED': {
        const paypalOrderId = r.supplementary_data?.related_ids?.order_id;
        const orderDoc = paypalOrderId ? await findOrderByPayPalOrderId(paypalOrderId) : null;
        if (orderDoc) await orderDoc.ref.update({ paymentStatus: 'failed', status: 'payment_denied' });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    console.error('[paypal-webhook] handling failed', event.event_type, err);
    // Let PayPal retry: forget we saw it.
    await seenRef.delete().catch(() => {});
    return NextResponse.json({ error: 'processing failed' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
