import { describe, expect, it } from 'vitest';
import type { Jersey } from '@/types';
import { priceCart, codeDiscountAmount } from './order-pricing';

const jersey = (id: string, price: number, type: Jersey['type'] = 'regular'): Jersey =>
  ({ id, price, type } as Jersey);

const catalog = [jersey('a', 100), jersey('b', 110, 'retro'), jersey('m', 150, 'mystery')];

describe('priceCart', () => {
  it('ignores client prices and charges catalogue price + flat shipping', () => {
    const r = priceCart([{ jerseyId: 'a', quantity: 1 }], catalog);
    expect(r.subtotal).toBe(100);
    expect(r.shipping).toBe(15);
    expect(r.total).toBe(115);
    expect(r.unknownIds).toEqual([]);
  });

  it('adds customization extras, but no player version on non-regular kits', () => {
    const r = priceCart(
      [
        { jerseyId: 'a', quantity: 1, customization: { customName: 'X', hasPatch: true, isPlayerVersion: true } },
        { jerseyId: 'b', quantity: 1, customization: { isPlayerVersion: true } },
      ],
      catalog,
    );
    expect(r.unitPrices).toEqual([130, 110]);
  });

  it('gives free shipping from 3 items', () => {
    const r = priceCart([{ jerseyId: 'a', quantity: 3 }], catalog);
    expect(r.shipping).toBe(0);
    expect(r.total).toBe(300);
  });

  it('applies only the bigger of quantity discount and code', () => {
    // 5 items → 15% quantity discount = 75; a 10% code (50) loses.
    const qty = priceCart([{ jerseyId: 'a', quantity: 5 }], catalog, { type: 'percentage', value: 10, minOrder: 0 });
    expect(qty.discount).toBe(75);
    expect(qty.codeApplied).toBe(false);
    expect(qty.total).toBe(425);

    // ₪100 fixed code beats the 75.
    const code = priceCart([{ jerseyId: 'a', quantity: 5 }], catalog, { type: 'fixed', value: 100, minOrder: 0 });
    expect(code.discount).toBe(100);
    expect(code.codeApplied).toBe(true);
    expect(code.total).toBe(400);
  });

  it('flags unknown ids and tampered quantities', () => {
    const r = priceCart(
      [
        { jerseyId: 'nope', quantity: 1 },
        { jerseyId: 'a', quantity: -2 },
        { jerseyId: 'a', quantity: 1.5 },
      ],
      catalog,
    );
    expect(r.unknownIds).toEqual(['nope', 'a', 'a']);
  });

  it('respects a code minimum order', () => {
    const r = priceCart([{ jerseyId: 'a', quantity: 1 }], catalog, { type: 'fixed', value: 20, minOrder: 200 });
    expect(r.belowCodeMinimum).toBe(true);
    expect(r.codeDiscount).toBe(0);
  });
});

describe('codeDiscountAmount', () => {
  it('floors percentages and caps at the subtotal', () => {
    expect(codeDiscountAmount({ type: 'percentage', value: 15, minOrder: 0 }, 115)).toBe(17);
    expect(codeDiscountAmount({ type: 'fixed', value: 500, minOrder: 0 }, 100)).toBe(100);
  });
});
