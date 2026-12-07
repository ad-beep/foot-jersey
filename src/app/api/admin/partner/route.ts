import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { requireAdmin } from '@/lib/admin-auth';
import { writeAuditLog } from '@/lib/audit-log';
import { getAdminDb } from '@/lib/firebase-admin';

// firebase-admin requires the Node runtime.
export const runtime = 'nodejs';

// Partner profit-share ledger. Payouts and settings live in Firestore and are
// only touched here, through the Admin SDK (client access is denied by rules).
const PARTNER_ID = 'dvir';
const PAYOUTS = 'partnerPayouts';
const SETTINGS = 'partnerSettings';

// Default start: the day the partnership began. Editable from the admin page.
const DEFAULT_SETTINGS = { startDate: '2026-12-07', sharePercent: 50 };

const isDateString = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const db = getAdminDb();
    const [settingsSnap, payoutsSnap] = await Promise.all([
      db.collection(SETTINGS).doc(PARTNER_ID).get(),
      db.collection(PAYOUTS).where('partner', '==', PARTNER_ID).get(),
    ]);
    const settings = { ...DEFAULT_SETTINGS, ...(settingsSnap.data() ?? {}) };
    const payouts = payoutsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          amount: data.amount as number,
          paidAt: data.paidAt as string,
          note: (data.note as string) || '',
          recordedBy: (data.recordedBy as string) || '',
        };
      })
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
    return NextResponse.json({
      settings: { startDate: settings.startDate, sharePercent: settings.sharePercent },
      payouts,
    });
  } catch (err) {
    console.error('[admin/partner] GET failed:', err);
    return NextResponse.json({ error: 'Failed to load partner data' }, { status: 500 });
  }
}

// Record a payment: { amount, paidAt: 'YYYY-MM-DD', note? }
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { amount, paidAt, note } = await request.json();
    const value = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > 1_000_000) {
      return NextResponse.json({ error: 'Enter an amount greater than 0' }, { status: 400 });
    }
    if (!isDateString(paidAt)) {
      return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
    }
    const cleanNote = typeof note === 'string' ? note.trim().slice(0, 200) : '';
    const rounded = Math.round(value * 100) / 100;

    const ref = await getAdminDb().collection(PAYOUTS).add({
      partner: PARTNER_ID,
      amount: rounded,
      paidAt,
      note: cleanNote,
      recordedBy: auth.email,
      createdAt: FieldValue.serverTimestamp(),
    });
    await writeAuditLog({
      action: 'partner.payout_recorded',
      adminEmail: auth.email,
      details: { partner: PARTNER_ID, payoutId: ref.id, amount: rounded, paidAt, note: cleanNote },
    });
    return NextResponse.json({ id: ref.id }, { status: 201 });
  } catch (err) {
    console.error('[admin/partner] POST failed:', err);
    return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 });
  }
}

// Delete a payment recorded by mistake: ?id=<payoutId>
export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  try {
    const ref = getAdminDb().collection(PAYOUTS).doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.partner !== PARTNER_ID) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }
    const data = snap.data()!;
    await ref.delete();
    await writeAuditLog({
      action: 'partner.payout_deleted',
      adminEmail: auth.email,
      details: { partner: PARTNER_ID, payoutId: id, amount: data.amount, paidAt: data.paidAt, note: data.note },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[admin/partner] DELETE failed:', err);
    return NextResponse.json({ error: 'Failed to delete payment' }, { status: 500 });
  }
}

// Update settings: { startDate?: 'YYYY-MM-DD', sharePercent?: number }
export async function PUT(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const { startDate, sharePercent } = await request.json();
    const update: Record<string, unknown> = {};
    if (startDate !== undefined) {
      if (!isDateString(startDate)) return NextResponse.json({ error: 'Invalid start date' }, { status: 400 });
      update.startDate = startDate;
    }
    if (sharePercent !== undefined) {
      const pct = Number(sharePercent);
      if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
        return NextResponse.json({ error: 'Share must be between 1 and 100' }, { status: 400 });
      }
      update.sharePercent = pct;
    }
    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }
    await getAdminDb().collection(SETTINGS).doc(PARTNER_ID).set(update, { merge: true });
    await writeAuditLog({
      action: 'partner.settings_changed',
      adminEmail: auth.email,
      details: { partner: PARTNER_ID, ...update },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[admin/partner] PUT failed:', err);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 });
  }
}
