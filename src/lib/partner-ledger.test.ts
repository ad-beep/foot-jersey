import { describe, expect, it } from 'vitest';
import { buildLedger, periodStart, type LedgerOrder } from './partner-ledger';
import { calcOrderCost } from './cost-utils';

const productMap = new Map([['a', { type: 'regular', isLongSleeve: false, teamName: 'A' }]]);
const item = { jerseyId: 'a', teamName: 'A', size: 'M', quantity: 3, totalPrice: 100 };

const order = (id: string, date: string, extra: Partial<LedgerOrder> = {}): LedgerOrder => ({
  id,
  items: [item],
  total: 300,
  paymentMethod: 'bit',
  status: 'processing',
  createdAt: new Date(date),
  ...extra,
});

// 3 fan jerseys via Bit: 300 − (3 × $8 × ₪3.5 = 84) = 216 profit. Free shipping (3+ items).
const PROFIT = calcOrderCost([item], 300, 'bit', productMap).profitILS;

describe('buildLedger', () => {
  const start = new Date('2026-12-07T00:00:00');

  it('splits profit and subtracts payouts, including partial payments', () => {
    const l = buildLedger({
      orders: [order('1', '2026-12-08T10:00:00')],
      payouts: [{ id: 'p', amount: 50, paidAt: new Date('2026-12-09T10:00:00') }],
      productMap, start, sharePercent: 50, mode: 'week',
    });
    expect(PROFIT).toBe(216);
    expect(l.profit).toBe(216);
    expect(l.share).toBe(108);
    expect(l.paid).toBe(50);
    expect(l.owed).toBe(58);
  });

  it('ignores orders before the start date and unapproved Bit orders', () => {
    const l = buildLedger({
      orders: [
        order('old', '2026-12-01T10:00:00'),
        order('pending', '2026-12-08T10:00:00', { status: 'pending_bit_approval' }),
        order('ok', '2026-12-08T11:00:00'),
      ],
      payouts: [], productMap, start, sharePercent: 50, mode: 'month',
    });
    expect(l.orders).toBe(1);
  });

  it('shows overpayment as a negative balance', () => {
    const l = buildLedger({
      orders: [order('1', '2026-12-08T10:00:00')],
      payouts: [{ id: 'p', amount: 130, paidAt: new Date('2026-12-09T10:00:00') }],
      productMap, start, sharePercent: 50, mode: 'week',
    });
    expect(l.owed).toBe(-22);
  });

  it('takes marketing spend off the profit before splitting, from the start date only', () => {
    const l = buildLedger({
      orders: [order('1', '2026-12-08T10:00:00')],
      payouts: [],
      marketing: [
        { amount: 100, spentAt: new Date('2026-12-09T12:00:00') }, // TikTok video: shared
        { amount: 999, spentAt: new Date('2026-12-01T12:00:00') }, // before the partnership
      ],
      productMap, start, sharePercent: 50, mode: 'week',
    });
    expect(l.orderProfit).toBe(216);
    expect(l.marketing).toBe(100);
    expect(l.profit).toBe(116);
    expect(l.share).toBe(58);
    expect(l.periods[0].marketing).toBe(100);
    expect(l.periods[0].profit).toBe(116);
  });

  it('charges the PayPal fee on card orders', () => {
    const card = calcOrderCost([item], 300, 'card', productMap).profitILS;
    expect(card).toBe(PROFIT - 15);
  });

  it('groups by Sunday-start weeks, newest first', () => {
    const l = buildLedger({
      orders: [order('1', '2026-12-08T10:00:00'), order('2', '2026-12-14T10:00:00')],
      payouts: [], productMap, start, sharePercent: 50, mode: 'week',
    });
    expect(l.periods.map((p) => p.key)).toEqual(['2026-12-13', '2026-12-06']);
    expect(periodStart(new Date('2026-12-12T23:00:00'), 'week').getDate()).toBe(6);
  });
});
