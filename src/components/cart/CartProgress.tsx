'use client';

import { PRICES, SHIPPING_POLICY } from '@/lib/constants';
import { nextQuantityTier } from '@/lib/quantity-discount';
import { cartNudge } from './CartParts';

/**
 * Progress meter toward the next real reward: free shipping first, then each
 * quantity-discount tier. Uses only the existing policy constants. Renders
 * nothing once the top tier is reached. The fill grows from the inline-start
 * edge, so it fills right-to-left in Hebrew without any extra code.
 */
export function CartProgress({ itemCount, isHe }: { itemCount: number; isHe: boolean }) {
  if (itemCount <= 0) return null;
  const free = SHIPPING_POLICY.freeShippingMinItems;
  const next = nextQuantityTier(itemCount);
  const target = itemCount < free ? free : next?.minItems ?? null;
  if (target === null) return null;
  const pct = Math.min(100, Math.round((itemCount / target) * 100));
  const text = cartNudge(itemCount, isHe);
  const reward =
    itemCount < free
      ? isHe ? `משלוח חינם (חיסכון ₪${PRICES.shippingFlat})` : `Free shipping (save ₪${PRICES.shippingFlat})`
      : isHe ? `${next!.percent}% הנחה` : `${next!.percent}% off`;

  return (
    <div role="group" aria-label={isHe ? 'התקדמות להטבה הבאה' : 'Progress to next reward'}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={itemCount}
        aria-valuetext={`${itemCount}/${target}`}
        className="h-2 bg-surface border border-border"
      >
        <div className="h-full bg-inverse transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-3 t-meta text-text">
        <span>{text}</span>
        <span className="shrink-0 text-text-muted"><bdi dir="ltr">{itemCount}/{target}</bdi> · {reward}</span>
      </div>
    </div>
  );
}
