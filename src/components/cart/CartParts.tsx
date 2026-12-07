'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Plus, Minus } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useCartStore } from '@/stores/cart-store';
import { Price } from '@/components/ui/price';
import { KitLine } from '@/components/product/ProductCard';
import { SHIPPING_POLICY, PRICES, CATEGORIES } from '@/lib/constants';
import { nextQuantityTier } from '@/lib/quantity-discount';
import { getKitInfo, kitLineParts } from '@/lib/kit-line';
import { getArrivalWindow, formatArrival } from '@/lib/arrival';
import { STORE } from '@/config/store';
import type { CartItem } from '@/types';

// ─── Line item ──────────────────────────────────────────────────────────────

export function CartLine({ item, compact = false }: { item: CartItem; compact?: boolean }) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const info = getKitInfo(item.jersey, locale);
  const c = item.customization;
  const p = PRICES.customization;
  const extras: { label: string; price: number }[] = [];
  if (c.customName || c.customNumber) {
    const txt = [c.customName === '+name' ? '' : c.customName, c.customNumber].filter(Boolean).join(' ');
    extras.push({ label: `${isHe ? 'שם ומספר' : 'Name and number'}${txt ? `: ${txt}` : ''}`, price: p.nameAndNumber });
  }
  if (c.hasPatch) extras.push({ label: `${isHe ? "פאצ'" : 'Patch'}${c.patchText ? `: ${c.patchText}` : ''}`, price: p.patch });
  if (c.isPlayerVersion) extras.push({ label: isHe ? 'גרסת שחקן' : 'Player version', price: p.playerVersion });
  if (c.hasPants) extras.push({ label: isHe ? 'מכנסיים תואמים' : 'Matching shorts', price: p.pants });
  const href = `/${locale}/product/${item.jerseyId}`;
  const qtyBtn = 'w-11 h-11 flex items-center justify-center border border-border text-text hover:border-border-strong disabled:text-text-muted disabled:hover:border-border';

  return (
    <li className="flex gap-3 py-4 border-b border-border">
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative shrink-0 w-16 h-20 bg-surface">
        {item.jersey.imageUrl && (
          <Image src={item.jersey.imageUrl} alt="" fill sizes="64px" className="object-contain p-1 mix-blend-multiply" />
        )}
      </Link>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link href={href} className="t-title text-text line-clamp-2 hover:underline underline-offset-4">{info.title}</Link>
          <Price value={item.totalPrice * item.quantity} className="shrink-0 text-text" />
        </div>
        <KitLine parts={kitLineParts(info, null, locale)} />
        <p className="t-meta text-text">{isHe ? 'מידה' : 'Size'} <bdi dir="ltr">{item.size}</bdi></p>
        {extras.map((x) => (
          <p key={x.label} className="t-meta text-text-muted">
            + <bdi>{x.label}</bdi> <bdi dir="ltr">₪{x.price}</bdi>
          </p>
        ))}
        {!compact && (
          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center" role="group" aria-label={isHe ? 'כמות' : 'Quantity'}>
              <button
                type="button"
                className={qtyBtn}
                onClick={() => updateQuantity(item.jerseyId, item.size, item.customization, item.quantity - 1)}
                disabled={item.quantity <= 1}
                aria-label={isHe ? 'פחות אחת' : 'One fewer'}
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="t-label w-10 text-center tabular-nums" aria-live="polite"><bdi dir="ltr">{item.quantity}</bdi></span>
              <button
                type="button"
                className={qtyBtn}
                onClick={() => updateQuantity(item.jerseyId, item.size, item.customization, item.quantity + 1)}
                disabled={item.quantity >= 10}
                aria-label={isHe ? 'עוד אחת' : 'One more'}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => removeItem(item.jerseyId, item.size, item.customization)}
              className="t-meta h-11 px-2 -me-2 text-text underline underline-offset-4 hover:no-underline"
            >
              {isHe ? 'הסרה' : 'Remove'}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

/** Cart nudge: next free-shipping or quantity-discount step. Null when nothing is left to unlock. */
export function cartNudge(n: number, isHe: boolean): string | null {
  const free = SHIPPING_POLICY.freeShippingMinItems;
  if (n > 0 && n < free) {
    const k = free - n;
    return isHe
      ? `עוד ${k === 1 ? 'חולצה אחת' : `${k} חולצות`} ומשלוח חינם, חיסכון של ₪${PRICES.shippingFlat}.`
      : `Add ${k} more for free shipping (save ₪${PRICES.shippingFlat}).`;
  }
  const next = nextQuantityTier(n);
  if (n >= free && next) {
    const k = next.minItems - n;
    return isHe
      ? `${k === 1 ? 'עוד חולצה אחת' : `עוד ${k} חולצות`} ו-${next.percent}% הנחה על כל ההזמנה.`
      : `Add ${k} more for ${next.percent}% off the whole order.`;
  }
  return null;
}

/** Client-only arrival line ("צפי הגעה: 14–21 בדצמבר"). Empty on the server. */
export function ArrivalLine({ locale }: { locale: 'he' | 'en' }) {
  const [txt, setTxt] = useState<string | null>(null);
  useEffect(() => { setTxt(formatArrival(getArrivalWindow(new Date(), STORE.leadTimeDays), locale)); }, [locale]);
  return (
    <p className="t-meta text-text min-h-[1.5em]">
      {txt && (locale === 'he' ? <>צפי הגעה: <bdi>{txt}</bdi></> : <>Estimated arrival: <bdi>{txt}</bdi></>)}
    </p>
  );
}

/** Empty cart: say what happens next and give one-tap routes into the catalogue. */
export function EmptyCart({ locale, onNavigate }: { locale: 'he' | 'en'; onNavigate?: () => void }) {
  const isHe = locale === 'he';
  const chip = 't-label inline-flex items-center h-11 px-4 border border-border-strong text-text hover:bg-surface';
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="t-body text-text">{isHe ? 'הסל ריק.' : 'Your cart is empty.'}</p>
        <p className="t-meta text-text-muted mt-1">
          {isHe
            ? `משלוח חינם מ-${SHIPPING_POLICY.freeShippingMinItems} חולצות. אפשר לבחור לפי ליגה:`
            : `Shipping is free from ${SHIPPING_POLICY.freeShippingMinItems} shirts. Pick a league to start:`}
        </p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {CATEGORIES.slice(0, 6).map((c) => (
          <li key={c.slug}>
            <Link href={`/${locale}/category/${c.slug}`} onClick={onNavigate} className={chip}>{isHe ? c.labelHe : c.labelEn}</Link>
          </li>
        ))}
        <li>
          <Link href={`/${locale}/mystery-box`} onClick={onNavigate} className={chip}>{isHe ? 'קופסת הפתעה' : 'Mystery box'}</Link>
        </li>
      </ul>
      <Link
        href={`/${locale}/discover`}
        onClick={onNavigate}
        className="t-label self-start inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4"
      >
        {isHe ? 'לכל החולצות' : 'All shirts'}
      </Link>
    </div>
  );
}
