import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/lib/firebase-admin';
import { requireAdmin } from '@/lib/admin-auth';
import { writeAuditLog } from '@/lib/audit-log';
import { refundCapture } from '@/lib/paypal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Admin-only: refund a PayPal/card order through the PayPal API, fully or
// partially. Bit orders are refunded by hand in the Bit app, so they're refused here.
// Body: { orderId: string, amount?: number (ILS, omit for full), reason?: string }
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  let body: { orderId?: string; amount?: number; reason?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const orderId = String(body.orderId || '').trim();
  if (!orderId) return NextResponse.json({ error: 'Missing orderId' }, { status: 400 });
  const amount = body.amount == null ? undefined : Number(body.amount);
  if (amount !== undefined && (!isFinite(amount) || amount <= 0)) {
    return NextResponse.json({ error: 'Amount must be a positive number' }, { status: 400 });
  }

  const db = getAdminDb();
  const orderRef = db.collection('orders').doc(orderId);
  const snap = await orderRef.get();
  if (!snap.exists) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  const order = snap.data()!;

  if (order.paymentMethod !== 'paypal' && order.paymentMethod !== 'card') {
    return NextResponse.json({ error: 'Only PayPal/card orders can be refunded here. Refund Bit payments in the Bit app.' }, { status: 400 });
  }
  const refundedSoFar = Number(order.refundedAmount || 0);
  const total = Number(order.total || 0);
  const requested = amount ?? total - refundedSoFar;
  if (requested <= 0 || refundedSoFar + requested > total + 0.01) {
    return NextResponse.json({ error: `Refund exceeds what's left (₪${(total - refundedSoFar).toFixed(2)})` }, { status: 400 });
  }

  // The capture id lives on the capturedPayments record written at checkout.
  let captureId: string | undefined = order.paypalCaptureId;
  if (!captureId && order.paypalOrderId) {
    const cap = await db.collection('capturedPayments').doc(order.paypalOrderId).get();
    captureId = cap.data()?.captureId || undefined;
  }
  if (!captureId) {
    return NextResponse.json({ error: 'No PayPal capture id on record. Refund from the PayPal dashboard instead.' }, { status: 409 });
  }

  // Same order + same cumulative amount = same key, so a double click can't refund twice.
  const idempotencyKey = `fj-refund-${orderId}-${(refundedSoFar + requested).toFixed(2)}`;
  const isFull = Math.abs(refundedSoFar + requested - total) < 0.01;
  const result = await refundCapture(captureId, {
    amount: isFull && refundedSoFar === 0 ? undefined : requested,
    currency: order.currency || 'ILS',
    note: body.reason,
    idempotencyKey,
  });

  if (!result.ok) {
    writeAuditLog({ action: 'order.refund_failed', adminEmail: auth.email, details: { orderId, requested, error: result.error } });
    return NextResponse.json({ error: `PayPal refused the refund: ${result.error}` }, { status: 502 });
  }

  const newRefunded = refundedSoFar + (result.amount ?? requested);
  await orderRef.update({
    refundedAmount: newRefunded,
    refundStatus: newRefunded >= total - 0.01 ? 'refunded' : 'partially_refunded',
    ...(newRefunded >= total - 0.01 ? { status: 'refunded', paymentStatus: 'refunded' } : {}),
    refunds: FieldValue.arrayUnion({
      refundId: result.refundId,
      amount: result.amount ?? requested,
      reason: body.reason || '',
      by: auth.email,
      at: new Date().toISOString(),
    }),
  });
  writeAuditLog({ action: 'order.refunded', adminEmail: auth.email, details: { orderId, refundId: result.refundId, amount: result.amount ?? requested } });

  return NextResponse.json({ success: true, refundId: result.refundId, refundedAmount: newRefunded });
}
