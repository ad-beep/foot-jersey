'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, query, orderBy, onSnapshot, Timestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '@/lib/firebase';
import { Loader2, Trash2, Wallet, TrendingUp, CheckCircle2, Settings2 } from 'lucide-react';
import type { CostItem, ProductInfo } from '@/lib/cost-utils';
import { buildLedger, type LedgerOrder, type PeriodMode } from '@/lib/partner-ledger';

interface FirestoreOrder {
  id: string;
  items: CostItem[];
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: Timestamp | null;
}

interface PayoutRow {
  id: string;
  amount: number;
  paidAt: string; // YYYY-MM-DD
  note: string;
  recordedBy: string;
}

interface SpendRow {
  amount: number;
  spentAt: Timestamp | null;
}

interface Settings {
  startDate: string;
  sharePercent: number;
}

const PARTNER = 'Dvir';

// Two decimals only when needed: ₪250 / ₪91.50
const money = (n: number) =>
  `${n < 0 ? '−' : ''}₪${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(Math.round(Math.abs(n) * 100) / 100) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// 'YYYY-MM-DD' → local midnight (Date.parse would read it as UTC).
const localDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const displayDate = (s: string) =>
  localDate(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

async function authHeader(): Promise<Record<string, string>> {
  const token = await getAuth().currentUser?.getIdToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function PartnerPage() {
  const [orders, setOrders] = useState<FirestoreOrder[]>([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [spends, setSpends] = useState<SpendRow[]>([]);
  const [productMap, setProductMap] = useState<Map<string, ProductInfo>>(new Map());
  const [settings, setSettings] = useState<Settings | null>(null);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [loadError, setLoadError] = useState('');
  const [mode, setMode] = useState<PeriodMode>('week');

  // Payment form
  const [amount, setAmount] = useState('');
  const [paidAt, setPaidAt] = useState(todayString());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Settings form
  const [showSettings, setShowSettings] = useState(false);
  const [draftStart, setDraftStart] = useState('');
  const [draftShare, setDraftShare] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() } as FirestoreOrder)));
      setOrdersLoaded(true);
    });
  }, []);

  // Marketing spend logged on the Marketing page — shared, so it comes off profit.
  useEffect(() => {
    const q = query(collection(db, 'marketingSpends'), orderBy('spentAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => setSpends(snap.docs.map((d) => d.data() as SpendRow)),
      (err) => console.error('marketingSpends subscription error:', err),
    );
  }, []);

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((res) => {
        const map = new Map<string, ProductInfo>();
        for (const p of (res.data ?? res ?? [])) {
          map.set(p.id, { type: p.type || 'regular', isLongSleeve: !!p.isLongSleeve, teamName: p.teamName || '' });
        }
        setProductMap(map);
      })
      .catch(() => {});
  }, []);

  const loadPartner = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/partner', { headers: await authHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setSettings(data.settings);
      setPayouts(data.payouts);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, []);

  useEffect(() => { loadPartner(); }, [loadPartner]);

  const ledger = useMemo(() => {
    if (!settings) return null;
    const ledgerOrders: LedgerOrder[] = orders.map((o) => ({
      id: o.id,
      items: o.items ?? [],
      total: o.total || 0,
      paymentMethod: o.paymentMethod,
      status: o.status,
      createdAt: o.createdAt?.toDate?.() ?? null,
    }));
    return buildLedger({
      orders: ledgerOrders,
      payouts: payouts.map((p) => ({ id: p.id, amount: p.amount, paidAt: localDate(p.paidAt), note: p.note })),
      marketing: spends.map((m) => ({ amount: m.amount || 0, spentAt: m.spentAt?.toDate?.() ?? new Date() })),
      productMap,
      start: localDate(settings.startDate),
      sharePercent: settings.sharePercent,
      mode,
    });
  }, [orders, payouts, spends, productMap, settings, mode]);

  const recordPayment = async (value?: number) => {
    const n = value ?? parseFloat(amount);
    if (!Number.isFinite(n) || n <= 0) {
      setFormError('Enter an amount greater than 0');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const res = await fetch('/api/admin/partner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
        body: JSON.stringify({ amount: n, paidAt, note }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save');
      setAmount('');
      setNote('');
      setPaidAt(todayString());
      await loadPartner();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const deletePayment = async (p: PayoutRow) => {
    if (!window.confirm(`Delete the ${money(p.amount)} payment from ${displayDate(p.paidAt)}?`)) return;
    const res = await fetch(`/api/admin/partner?id=${encodeURIComponent(p.id)}`, {
      method: 'DELETE',
      headers: await authHeader(),
    });
    if (res.ok) await loadPartner();
    else setLoadError((await res.json().catch(() => ({}))).error || 'Failed to delete');
  };

  const saveSettings = async () => {
    const res = await fetch('/api/admin/partner', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(await authHeader()) },
      body: JSON.stringify({ startDate: draftStart, sharePercent: Number(draftShare) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoadError(data.error || 'Failed to save settings');
      return;
    }
    setShowSettings(false);
    await loadPartner();
  };

  if (loadError && !settings) {
    return <div className="p-6 text-sm text-red-400">{loadError}</div>;
  }
  if (!ordersLoaded || !settings || !ledger) {
    return (
      <div className="p-6 flex items-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
      </div>
    );
  }

  const owed = ledger.owed;
  const settled = Math.abs(owed) < 0.01;

  return (
    <div className="p-6 max-w-[1000px]">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold mb-1">{PARTNER}</h1>
          <p className="text-sm text-gray-500">
            {settings.sharePercent}% of profit · counting orders from{' '}
            <span className="text-gray-400 font-semibold">{displayDate(settings.startDate)}</span>
          </p>
        </div>
        <button
          onClick={() => {
            setDraftStart(settings.startDate);
            setDraftShare(String(settings.sharePercent));
            setShowSettings((s) => !s);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/10 text-[11px] font-semibold text-gray-400 hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <Settings2 className="w-3.5 h-3.5" /> Settings
        </button>
      </div>

      {loadError && (
        <div className="mb-4 px-4 py-3 rounded-xl border border-red-500/40 bg-red-500/10 text-red-400 text-sm">{loadError}</div>
      )}

      {showSettings && (
        <div className="mb-6 rounded-2xl border border-white/8 bg-white/[0.025] p-5 flex flex-wrap items-end gap-4">
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-gray-400">
            Partnership start date
            <input
              type="date"
              value={draftStart}
              onChange={(e) => setDraftStart(e.target.value)}
              className="h-9 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-white [color-scheme:dark]"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-gray-400">
            {PARTNER}&apos;s share (%)
            <input
              type="number"
              min={1}
              max={100}
              value={draftShare}
              onChange={(e) => setDraftShare(e.target.value)}
              className="h-9 w-24 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-white"
            />
          </label>
          <button
            onClick={saveSettings}
            className="h-9 px-4 rounded-lg bg-cyan-500/15 text-cyan-400 text-sm font-semibold hover:bg-cyan-500/25 transition-colors"
          >
            Save
          </button>
          <p className="basis-full text-[11px] text-gray-600">
            Only orders on or after the start date count toward {PARTNER}&apos;s share. Changes are recorded in the audit log.
          </p>
        </div>
      )}

      {/* ── Balance ── */}
      <div
        className={`mb-6 rounded-2xl border p-6 flex flex-col items-center text-center ${
          settled
            ? 'border-green-500/30 bg-green-500/[0.06]'
            : owed > 0
            ? 'border-amber-500/30 bg-amber-500/[0.06]'
            : 'border-cyan-500/30 bg-cyan-500/[0.06]'
        }`}
      >
        {settled ? (
          <>
            <CheckCircle2 className="w-5 h-5 text-green-400 mb-2" />
            <span className="text-3xl font-extrabold tracking-tight text-green-400">All settled</span>
            <span className="text-xs text-gray-500 mt-2">You don&apos;t owe {PARTNER} anything right now · paid so far {money(ledger.paid)}</span>
          </>
        ) : owed > 0 ? (
          <>
            <Wallet className="w-5 h-5 text-amber-400 mb-2" />
            <span className="text-4xl font-extrabold tracking-tight text-amber-400 tabular-nums">{money(owed)}</span>
            <span className="text-xs text-gray-500 mt-2">Still to pay {PARTNER} · paid so far {money(ledger.paid)}</span>
          </>
        ) : (
          <>
            <Wallet className="w-5 h-5 text-cyan-400 mb-2" />
            <span className="text-4xl font-extrabold tracking-tight text-cyan-400 tabular-nums">{money(-owed)}</span>
            <span className="text-xs text-gray-500 mt-2">Paid ahead: this comes off {PARTNER}&apos;s next share · paid so far {money(ledger.paid)}</span>
          </>
        )}
      </div>

      {/* ── Totals ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: `Order profit (${ledger.orders})`, value: ledger.orderProfit, cls: 'text-gray-300' },
          { label: 'Marketing (shared)', value: -ledger.marketing, cls: 'text-orange-300' },
          { label: 'Profit to split', value: ledger.profit, cls: ledger.profit >= 0 ? 'text-green-400' : 'text-red-400' },
          { label: `${PARTNER}'s ${settings.sharePercent}%`, value: ledger.share, cls: 'text-white' },
        ].map((c) => (
          <div key={c.label} className="flex flex-col items-center py-5 px-3 rounded-2xl border border-white/7 bg-white/[0.02]">
            <span className={`text-2xl font-extrabold tracking-tight tabular-nums ${c.cls}`}>{money(c.value)}</span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mt-2 text-center">{c.label}</span>
          </div>
        ))}
      </div>

      {/* ── Record a payment ── */}
      <div className="mb-8 rounded-2xl border border-white/8 bg-white/[0.025] p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-4">Record a payment to {PARTNER}</p>
        <form
          onSubmit={(e) => { e.preventDefault(); recordPayment(); }}
          className="flex flex-wrap items-end gap-3"
        >
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-gray-400">
            Amount (₪)
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250"
              className="h-9 w-32 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-white tabular-nums"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-gray-400">
            Date paid
            <input
              type="date"
              value={paidAt}
              max={todayString()}
              onChange={(e) => setPaidAt(e.target.value)}
              className="h-9 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-white [color-scheme:dark]"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold text-gray-400 flex-1 min-w-[160px]">
            Note (optional)
            <input
              type="text"
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Bit transfer"
              className="h-9 px-3 rounded-lg bg-white/[0.04] border border-white/10 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-lg bg-cyan-500/15 text-cyan-400 text-sm font-semibold hover:bg-cyan-500/25 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Add payment'}
          </button>
          {owed > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (window.confirm(`Record a payment of ${money(owed)} (the full balance)?`)) recordPayment(owed);
              }}
              className="h-9 px-4 rounded-lg border border-white/10 text-gray-300 text-sm font-semibold hover:bg-white/[0.06] transition-colors disabled:opacity-50"
            >
              Paid full balance ({money(owed)})
            </button>
          )}
        </form>
        {formError && <p className="mt-3 text-xs text-red-400">{formError}</p>}
      </div>

      {/* ── Breakdown by period ── */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> By {mode}
          </p>
          <div className="flex gap-1 p-1 rounded-lg border border-white/8 bg-white/[0.02]">
            {(['week', 'month'] as PeriodMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 rounded-md text-[11px] font-semibold capitalize transition-colors ${
                  mode === m ? 'bg-cyan-500/15 text-cyan-400' : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        {ledger.periods.length === 0 ? (
          <p className="text-sm text-gray-600">No orders or payments since {displayDate(settings.startDate)} yet.</p>
        ) : (
          <div className="rounded-2xl border border-white/8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-widest text-gray-600 border-b border-white/8">
                  <th className="text-left font-bold px-4 py-3">Period</th>
                  <th className="text-right font-bold px-4 py-3">Orders</th>
                  <th className="text-right font-bold px-4 py-3">Marketing</th>
                  <th className="text-right font-bold px-4 py-3">Profit</th>
                  <th className="text-right font-bold px-4 py-3">{PARTNER}&apos;s share</th>
                  <th className="text-right font-bold px-4 py-3">Paid</th>
                </tr>
              </thead>
              <tbody>
                {ledger.periods.map((p) => (
                  <tr key={p.key} className="border-b border-white/5 last:border-0">
                    <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{p.label}</td>
                    <td className="px-4 py-3 text-right text-gray-400 tabular-nums">{p.orders}</td>
                    <td className="px-4 py-3 text-right text-orange-300/80 tabular-nums">{p.marketing ? money(-p.marketing) : '—'}</td>
                    <td className={`px-4 py-3 text-right tabular-nums ${p.profit >= 0 ? 'text-gray-300' : 'text-red-400'}`}>{money(p.profit)}</td>
                    <td className="px-4 py-3 text-right text-white font-semibold tabular-nums">{money(p.share)}</td>
                    <td className="px-4 py-3 text-right text-gray-400 tabular-nums">{p.paid ? money(p.paid) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-[11px] text-gray-600">
          Profit = orders minus jersey cost, shipping and PayPal fee, minus marketing logged on the Marketing page. Same numbers as the dashboard. Bit orders count once approved.
        </p>
      </div>

      {/* ── Payment history ── */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-3">Payments ({payouts.length})</p>
        {payouts.length === 0 ? (
          <p className="text-sm text-gray-600">No payments recorded yet.</p>
        ) : (
          <div className="rounded-2xl border border-white/8 divide-y divide-white/5">
            {payouts.map((p) => (
              <div key={p.id} className="flex items-center gap-4 px-4 py-3">
                <span className="text-white font-semibold tabular-nums w-24">{money(p.amount)}</span>
                <span className="text-gray-400 text-sm w-28 shrink-0">{displayDate(p.paidAt)}</span>
                <span className="text-gray-500 text-sm flex-1 truncate">{p.note}</span>
                <button
                  onClick={() => deletePayment(p)}
                  aria-label={`Delete payment of ${money(p.amount)}`}
                  className="p-1.5 rounded-md text-gray-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
