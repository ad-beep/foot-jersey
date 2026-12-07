import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';
import { sendBitApprovedEmail } from '@/lib/email';
import { requireAdmin } from '@/lib/admin-auth';
import { writeAuditLog } from '@/lib/audit-log';
import { incrementProductSales } from '@/lib/product-sales';
import { dispatchToSupplier } from '@/lib/supplier-agent';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { orderId, customerEmail } = await request.json();

    if (!orderId) {
      return NextResponse.json({ error: 'Missing orderId' }, { status: 400 });
    }

    // Fetch the order to get full details
    const orderRef = getAdminDb().collection('orders').doc(orderId);
    const orderSnap = await orderRef.get();

    if (!orderSnap.exists) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const order = orderSnap.data();

    // Idempotency: already approved — return success without re-sending email
    if (order?.status === 'processing') {
      return NextResponse.json({ success: true, message: 'Order already approved' });
    }

    // Send approval email FIRST — if it fails we can retry without having
    // already mutated Firestore state, so the admin can safely retry the approval.
    const email = customerEmail || order?.shippingInfo?.email;
    writeAuditLog({ action: 'order.bit_approved', adminEmail: auth.email, details: { orderId, customerEmail: email } });
    if (email) {
      const customerName = order?.shippingInfo?.name || 'Customer';
      const mappedItems = Array.isArray(order?.items) && order.items.length > 0
        ? order.items.map((item: Record<string, unknown>) => ({
            teamName: String(item.teamName || ''),
            size: String(item.size || ''),
            quantity: Number(item.quantity) || 1,
            totalPrice: Number(item.totalPrice) || 0,
            customization: item.customization as Record<string, unknown> | undefined,
          }))
        : undefined;
      await sendBitApprovedEmail({
        to: email,
        customerName,
        orderId,
        total: order?.total ?? 0,
        subtotal: order?.subtotal,
        shipping: order?.shipping ?? 0,
        discountAmount: order?.discountAmount ?? 0,
        discountCode: order?.discountCode ?? undefined,
        items: mappedItems,
        shippingAddress: order?.shippingInfo ? {
          street: String(order.shippingInfo.street || ''),
          city: String(order.shippingInfo.city || ''),
          zip: String(order.shippingInfo.zip || ''),
          country: String(order.shippingInfo.country || ''),
        } : undefined,
      });
    }

    // Mark as processing AFTER email succeeds — keeps order in retryable 'pending' state
    // if email delivery fails (network error, etc.)
    await orderRef.update({
      status: 'processing',
      paymentStatus: 'completed',
      approvedAt: new Date().toISOString(),
    });

    // Bit is paid once approved: hand the order to the supplier agent (no-op unless configured).
    dispatchToSupplier(orderId);

    // Most Wanted sales counter — BIT orders only count as sold once approved here.
    if (Array.isArray(order?.items) && order.items.length > 0) {
      incrementProductSales(
        order.items.map((item: Record<string, unknown>) => ({
          jerseyId: String(item.jerseyId || ''),
          quantity: Number(item.quantity) || 1,
        })),
      );
    }

    return NextResponse.json({ success: true, message: 'Order approved and email sent' });
  } catch (error) {
    console.error('Error approving BIT order:', error);
    return NextResponse.json({ error: 'Failed to approve order' }, { status: 500 });
  }
}
