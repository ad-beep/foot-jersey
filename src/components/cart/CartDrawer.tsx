'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useCartStore } from '@/stores/cart-store';
import { useHydration } from '@/hooks/useHydration';
import { useLocale } from '@/hooks/useLocale';
import { Price } from '@/components/ui/price';
import { summarizeCart } from '@/lib/shipping-split';
import { PRICES } from '@/lib/constants';
import { quantityDiscountPercent, quantityDiscountAmount } from '@/lib/quantity-discount';
import { CartLine, cartNudge } from './CartParts';
import type { Dictionary } from '@/i18n/dictionaries';
import type { CartItem } from '@/types';

interface CartDrawerProps {
  dict: Dictionary;
}

const lineKey = (item: CartItem) =>
  `${item.jerseyId}-${item.size}-${item.customization?.customName ?? ''}-${item.customization?.customNumber ?? ''}-${item.customization?.hasPatch ? 1 : 0}-${item.customization?.hasPants ? 1 : 0}-${item.customization?.isPlayerVersion ? 1 : 0}`;

// Side drawer on desktop, full-height sheet on mobile. Radix gives the focus trap,
// Esc and focus return. Opening and closing are the only motion (CSS, 150ms).
export function CartDrawer({ dict: _dict }: CartDrawerProps) {
  const isOpen = useCartStore((s) => s.isOpen);
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const items = useCartStore((s) => s.items);
  const hydrated = useHydration();
  const { locale } = useLocale();
  const isHe = locale === 'he';

  const split = useMemo(() => summarizeCart(hydrated ? items : []), [items, hydrated]);
  const hasItems = hydrated && items.length > 0;
  const nudge = cartNudge(split.itemCount, isHe);
  // Same quantity-discount maths as the cart page; codes are checkout-only.
  const qtyPct = quantityDiscountPercent(split.itemCount);
  const qtyOff = quantityDiscountAmount(split.itemCount, split.subtotal);
  const total = Math.max(0, split.subtotal + split.shipping - qtyOff);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setCartOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-[var(--scrim)]" />
        <Dialog.Content
          dir={isHe ? 'rtl' : 'ltr'}
          className="fixed top-0 bottom-0 end-0 z-[70] w-full max-w-[420px] flex flex-col bg-bg border-s border-border"
          aria-describedby={undefined}
        >
          <div className="flex items-center justify-between h-14 px-4 border-b border-border shrink-0">
            <Dialog.Title className="t-h2 text-text">
              {isHe ? 'סל' : 'Cart'}
              {hasItems && <> (<bdi dir="ltr">{split.itemCount}</bdi>)</>}
            </Dialog.Title>
            <Dialog.Close className="w-11 h-11 -me-3 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
              <X className="w-5 h-5" aria-hidden="true" />
            </Dialog.Close>
          </div>

          {hasItems ? (
            <>
              <ul className="flex-1 overflow-y-auto px-4">
                {items.map((item) => <CartLine key={lineKey(item)} item={item} />)}
              </ul>
              <div className="shrink-0 px-4 pt-4 border-t border-border flex flex-col gap-3" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
                <dl className="t-body">
                  <div className="flex justify-between">
                    <dt className="text-text">{isHe ? 'חולצות' : 'Shirts'}</dt>
                    <dd><Price value={split.subtotal} size="t-label" className="text-text" /></dd>
                  </div>
                  {qtyOff > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-text">{isHe ? <>הנחת כמות <bdi dir="ltr">{qtyPct}%</bdi></> : <>Quantity discount <bdi dir="ltr">{qtyPct}%</bdi></>}</dt>
                      <dd className="text-text tabular-nums"><bdi dir="ltr">−₪{qtyOff}</bdi></dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-text">{isHe ? 'משלוח' : 'Shipping'}</dt>
                    <dd className="text-text tabular-nums">{split.freeShipping ? (isHe ? 'חינם' : 'Free') : <bdi dir="ltr">₪{PRICES.shippingFlat}</bdi>}</dd>
                  </div>
                  <div className="flex justify-between items-baseline pt-2 mt-2 border-t border-border">
                    <dt className="t-label text-text">{isHe ? 'סה״כ' : 'Total'}</dt>
                    <dd><Price value={total} size="t-price" className="text-text" /></dd>
                  </div>
                </dl>
                {nudge && <p className="t-meta text-text">{nudge}</p>}
                <p className="t-meta text-text-muted">{isHe ? 'קוד הנחה מזינים בקופה.' : 'Discount codes go in at checkout.'}</p>
                <Link
                  href={`/${locale}/cart`}
                  onClick={() => setCartOpen(false)}
                  className="t-label h-14 flex items-center justify-center bg-inverse text-on-inverse hover:underline underline-offset-4"
                >
                  {isHe ? 'לקופה' : 'Checkout'}
                </Link>
                <Dialog.Close className="t-label h-11 text-text underline underline-offset-4 hover:no-underline">
                  {isHe ? 'להמשיך לקנות' : 'Keep shopping'}
                </Dialog.Close>
              </div>
            </>
          ) : (
            <div className="flex-1 px-4 py-6 flex flex-col gap-6">
              <p className="t-body text-text">{isHe ? 'הסל ריק.' : 'Your cart is empty.'}</p>
              <Link
                href={`/${locale}/discover`}
                onClick={() => setCartOpen(false)}
                className="t-label self-start inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4"
              >
                {isHe ? 'לכל החולצות' : 'All shirts'}
              </Link>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
