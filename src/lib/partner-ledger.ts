// Partner profit-share ledger: how much of the profit belongs to the partner,
// how much has been paid, and what is still owed. Pure functions — the admin
// page feeds in orders (from Firestore) and payouts (from /api/admin/partner).
import { calcOrderCost, type CostItem, type ProductInfo } from './cost-utils';

export interface LedgerOrder {
  id: string;
  items: CostItem[];
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: Date | null;
}

export interface Payout {
  id: string;
  amount: number;
  paidAt: Date;
  note?: string;
}

/** Ad spend logged on the Marketing page. Shared cost: comes off profit before the split. */
export interface MarketingCost {
  amount: number;
  spentAt: Date;
}

export type PeriodMode = 'week' | 'month';

export interface PeriodRow {
  key: string;
  label: string;
  start: Date;
  orders: number;
  /** Order profit minus marketing spent in the period. */
  profit: number;
  marketing: number;
  share: number;
  paid: number;
}

export interface Ledger {
  orders: number;
  /** Profit from orders, before marketing. */
  orderProfit: number;
  marketing: number;
  /** orderProfit − marketing: the amount that is split. */
  profit: number;
  share: number;
  paid: number;
  /** share − paid. Positive: still owed to the partner. Negative: paid ahead. */
  owed: number;
  periods: PeriodRow[];
}

/** Bit orders awaiting approval aren't paid yet, so they aren't profit yet. */
export function isCountableOrder(o: LedgerOrder, start: Date): boolean {
  if (!o.createdAt || o.createdAt < start) return false;
  return o.status !== 'pending_bit_approval';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** Start of the period containing `d`. Weeks run Sunday–Saturday (Israeli week). */
export function periodStart(d: Date, mode: PeriodMode): Date {
  if (mode === 'month') return new Date(d.getFullYear(), d.getMonth(), 1);
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  day.setDate(day.getDate() - day.getDay());
  return day;
}

function periodLabel(start: Date, mode: PeriodMode): string {
  if (mode === 'month') return `${MONTHS[start.getMonth()]} ${start.getFullYear()}`;
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
}

const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

export function buildLedger(params: {
  orders: LedgerOrder[];
  payouts: Payout[];
  marketing?: MarketingCost[];
  productMap: Map<string, ProductInfo>;
  start: Date;
  sharePercent: number;
  mode: PeriodMode;
}): Ledger {
  const { orders, payouts, marketing = [], productMap, start, sharePercent, mode } = params;
  const rate = sharePercent / 100;
  const rows = new Map<string, PeriodRow>();

  const rowFor = (d: Date): PeriodRow => {
    const s = periodStart(d, mode);
    const key = keyOf(s);
    let row = rows.get(key);
    if (!row) {
      row = { key, label: periodLabel(s, mode), start: s, orders: 0, profit: 0, marketing: 0, share: 0, paid: 0 };
      rows.set(key, row);
    }
    return row;
  };

  let count = 0;
  let profit = 0;
  for (const o of orders) {
    if (!isCountableOrder(o, start)) continue;
    const p = calcOrderCost(o.items ?? [], o.total || 0, o.paymentMethod, productMap).profitILS;
    count += 1;
    profit += p;
    const row = rowFor(o.createdAt!);
    row.orders += 1;
    row.profit += p;
  }

  // Marketing from the start date on is shared; earlier spend was before the partnership.
  let marketingTotal = 0;
  for (const m of marketing) {
    if (m.spentAt < start || !(m.amount > 0)) continue;
    marketingTotal += m.amount;
    const row = rowFor(m.spentAt);
    row.marketing += m.amount;
    row.profit -= m.amount;
  }

  let paid = 0;
  for (const p of payouts) {
    paid += p.amount;
    rowFor(p.paidAt).paid += p.amount;
  }

  const periods = [...rows.values()]
    .map((r) => ({
      ...r,
      profit: round2(r.profit),
      marketing: round2(r.marketing),
      share: round2(r.profit * rate),
      paid: round2(r.paid),
    }))
    .sort((a, b) => b.start.getTime() - a.start.getTime());

  const netProfit = profit - marketingTotal;
  const share = round2(netProfit * rate);
  return {
    orders: count,
    orderProfit: round2(profit),
    marketing: round2(marketingTotal),
    profit: round2(netProfit),
    share,
    paid: round2(paid),
    owed: round2(share - paid),
    periods,
  };
}
