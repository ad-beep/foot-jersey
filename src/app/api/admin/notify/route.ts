import { timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Feed for the owner's desktop app ("FootJersey Admin"): how many orders are
// waiting, and the newest ones, so it can show a notification. Read-only and
// deliberately thin: order number, total, payment method and status only. No
// names, addresses or phone numbers ever leave through here.
//
// Auth is a long random token (ADMIN_NOTIFY_TOKEN in Vercel) rather than the
// admin login, because the desktop app polls in the background without a
// browser session. Unset token = endpoint off.
const WAITING = ['pending', 'pending_bit_approval'];

// Forgiving about how the key was pasted into Vercel: surrounding spaces,
// line breaks, quotes, or the whole "Authorization: Bearer …" line.
const clean = (v: string) =>
  v.trim().replace(/^["']|["']$/g, '').replace(/^authorization:\s*/i, '').replace(/^bearer\s+/i, '').trim();

function authorized(req: NextRequest): boolean {
  const expected = clean(process.env.ADMIN_NOTIFY_TOKEN || '');
  if (expected.length < 32) return false;
  const got = clean(req.headers.get('authorization') || '');
  const a = Buffer.from(got);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: NextRequest) {
  if (!process.env.ADMIN_NOTIFY_TOKEN?.trim()) {
    return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  }
  if (!authorized(req)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  try {
    const snap = await getAdminDb().collection('orders').where('status', 'in', WAITING).get();
    const orders = snap.docs
      .map((d) => {
        const o = d.data();
        const created = o.createdAt?.toMillis?.() ?? 0;
        return {
          id: d.id,
          orderNumber: (o.orderNumber as number) ?? null,
          total: (o.total as number) ?? 0,
          method: (o.paymentMethod as string) ?? '',
          status: o.status as string,
          createdAt: created,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    return NextResponse.json(
      {
        waiting: orders.length,
        bitToApprove: orders.filter((o) => o.status === 'pending_bit_approval').length,
        latest: orders.slice(0, 20),
        now: Date.now(),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (err) {
    console.error('[admin/notify]', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
