'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { useAnalyticsStore } from '@/stores/analytics-store';
import { ProductWall } from '@/components/listing/ProductWall';
import { SHIPPING_POLICY } from '@/lib/constants';
import type { CartItem, Jersey } from '@/types';

/**
 * "Add another shirt" row under the cart lines: up to 4 shirts from the same
 * leagues as what is already in the cart (shirts already in the cart and mystery
 * boxes excluded). Each card links to its product page, so size is still chosen
 * there. Nothing renders until the catalogue has loaded.
 */
export function CartUpsell({ items }: { items: CartItem[] }) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const getScore = useAnalyticsStore((s) => s.getScore);
  const [catalogue, setCatalogue] = useState<Jersey[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/products')
      .then((r) => r.json())
      .then((res) => {
        const list = res?.data ?? res;
        if (!cancelled && Array.isArray(list)) setCatalogue(list as Jersey[]);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const inCartIds = useMemo(() => new Set(items.map((i) => i.jerseyId)), [items]);
  const leagues = useMemo(() => new Set(items.map((i) => i.jersey.league)), [items]);
  const count = items.reduce((n, i) => n + i.quantity, 0);

  const picks = useMemo(() => {
    const pool = catalogue.filter((j) => j.type !== 'mystery' && !inCartIds.has(j.id));
    const same = pool.filter((j) => leagues.has(j.league));
    const rest = pool.filter((j) => !leagues.has(j.league));
    return [...same, ...rest]
      .map((j) => ({ j, s: getScore(j.id) + (leagues.has(j.league) ? 1000 : 0) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 4)
      .map((x) => x.j);
  }, [catalogue, inCartIds, leagues, getScore]);

  if (picks.length === 0) return null;
  const free = SHIPPING_POLICY.freeShippingMinItems;
  const heading = count < free
    ? isHe ? `להוסיף עוד חולצה? משלוח חינם מ-${free} חולצות` : `Add another shirt? Shipping is free from ${free}`
    : isHe ? 'אולי תאהבו גם' : 'You might also like';

  return (
    <section className="mt-10 pt-6 border-t border-border" aria-labelledby="cart-upsell-heading">
      <h2 id="cart-upsell-heading" className="t-h2 text-text mb-6">{heading}</h2>
      <ProductWall jerseys={picks} priorityCount={0} className="lg:grid-cols-4" />
    </section>
  );
}
