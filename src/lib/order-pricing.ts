// Server-side order pricing. The single source of truth for what a cart costs.
//
// The browser's cart prices, totals and discount amounts are NEVER trusted for
// money: /api/paypal/create-order charges the total computed here, and
// /api/orders checks the amount PayPal actually captured against it.
import type { CartCustomization, Jersey } from '@/types';
import { PRICES, SHIPPING_POLICY } from './constants';
import { calculateCustomizationPrice } from './utils';
import { quantityDiscountAmount } from './quantity-discount';

// Rounding slack (₪) when comparing a paid amount with the server total.
export const PRICE_TOLERANCE = 1;

export interface PricingItemInput {
  jerseyId: string;
  quantity: number;
  customization?: Partial<CartCustomization> | null;
}

export interface CodeDiscount {
  type: string; // 'percentage' | 'fixed'
  value: number;
  minOrder: number;
}

export interface PricedCart {
  /** Server unit price per input item, same order as the input. */
  unitPrices: number[];
  itemCount: number;
  subtotal: number;
  shipping: number;
  codeDiscount: number;
  quantityDiscount: number;
  /** The one discount applied: the bigger of the code and the quantity ladder. */
  discount: number;
  /** True when the code discount wins (the order should record the code). */
  codeApplied: boolean;
  total: number;
  /** jerseyIds not found in the catalogue. Non-empty means the cart can't be priced. */
  unknownIds: string[];
  /** Set when a code was given but the subtotal is under its minimum. */
  belowCodeMinimum: boolean;
}

export function unitPrice(jersey: Jersey, customization?: Partial<CartCustomization> | null): number {
  const c = customization ?? {};
  const isMystery = jersey.type === 'mystery';
  const playerVersionAllowed = jersey.type === 'regular' || jersey.type === 'world_cup';
  return (
    jersey.price +
    calculateCustomizationPrice({
      hasNameNumber: !!(c.customName || c.customNumber),
      hasPatch: !!c.hasPatch,
      hasPants: !!c.hasPants,
      isPlayerVersion: !isMystery && playerVersionAllowed && !!c.isPlayerVersion,
    })
  );
}

export function codeDiscountAmount(code: CodeDiscount, subtotal: number): number {
  if (code.minOrder > 0 && subtotal < code.minOrder) return 0;
  const raw =
    code.type === 'percentage' ? Math.floor((subtotal * code.value) / 100) : code.value;
  return Math.max(0, Math.min(raw, subtotal));
}

/**
 * Prices a cart from the catalogue. Mirrors the cart page: one discount per
 * order (the bigger of the code and the quantity ladder), flat shipping under
 * the free-shipping item count, total floored at 0.
 */
export function priceCart(
  items: PricingItemInput[],
  catalog: Jersey[],
  code: CodeDiscount | null = null,
): PricedCart {
  const byId = new Map(catalog.map((j) => [j.id, j]));
  const unknownIds: string[] = [];
  const unitPrices: number[] = [];
  let itemCount = 0;
  let subtotal = 0;

  for (const item of items) {
    const qty = Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0;
    if (qty === 0) {
      // A zero/negative/fractional quantity can only come from a tampered cart.
      unknownIds.push(item.jerseyId);
      unitPrices.push(0);
      continue;
    }
    const jersey = byId.get(item.jerseyId);
    if (!jersey) {
      unknownIds.push(item.jerseyId);
      unitPrices.push(0);
      continue;
    }
    const price = unitPrice(jersey, item.customization);
    unitPrices.push(price);
    itemCount += qty;
    subtotal += price * qty;
  }

  const freeShipping = itemCount >= SHIPPING_POLICY.freeShippingMinItems;
  const shipping = itemCount === 0 || freeShipping ? 0 : PRICES.shippingFlat;
  const codeDiscount = code ? codeDiscountAmount(code, subtotal) : 0;
  const quantityDiscount = quantityDiscountAmount(itemCount, subtotal);
  const codeApplied = codeDiscount > 0 && codeDiscount > quantityDiscount;
  const discount = Math.max(codeDiscount, quantityDiscount);
  const total = Math.max(0, Math.round((subtotal + shipping - discount) * 100) / 100);

  return {
    unitPrices,
    itemCount,
    subtotal,
    shipping,
    codeDiscount,
    quantityDiscount,
    discount,
    codeApplied,
    total,
    unknownIds,
    belowCodeMinimum: !!code && code.minOrder > 0 && subtotal < code.minOrder,
  };
}
