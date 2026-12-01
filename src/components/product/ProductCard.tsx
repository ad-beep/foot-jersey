'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useCartStore } from '@/stores/cart-store';
import { useAnalyticsStore } from '@/stores/analytics-store';
import { useToast } from '@/components/ui/toast';
import { Price } from '@/components/ui/price';
import { cn } from '@/lib/utils';
import { KIDS_SIZES } from '@/lib/constants';
import { trackAddToCart } from '@/lib/analytics-events';
import { MYSTERY_ACCENT } from '@/lib/mystery-jerseys';
import { getKitInfo, kitLineParts } from '@/lib/kit-line';
import type { Jersey, Size } from '@/types';

interface ProductCardProps {
  jersey: Jersey;
  priority?: boolean;
  className?: string;
  imageSizes?: string;
  imageQuality?: number;
}

/** One data line: each part isolated so seasons and sizes never garble in RTL. */
export function KitLine({ parts, className }: { parts: string[]; className?: string }) {
  return (
    <p className={cn('t-meta text-text-muted truncate', className)}>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {i > 0 && ' · '}
          <bdi>{p}</bdi>
        </React.Fragment>
      ))}
    </p>
  );
}

const IMG_CLS = 'object-contain p-[4%] mix-blend-multiply';

export const ProductCard = React.memo(function ProductCard({
  jersey,
  priority = false,
  className,
  imageSizes,
  imageQuality,
}: ProductCardProps) {
  const { locale } = useLocale();
  const hydrated = useHydration();
  const isFav = useFavoritesStore((s) => s.isFavorite(jersey.id));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const addItem = useCartStore((s) => s.addItem);
  const recordInteraction = useAnalyticsStore((s) => s.recordInteraction);
  const recordCartAdd = useAnalyticsStore((s) => s.recordCartAdd);
  const { toast } = useToast();

  const [imgError, setImgError] = useState(false);
  const [imgRetry, setImgRetry] = useState(0);
  const [quickOpen, setQuickOpen] = useState(false);
  const [slide, setSlide] = useState(0);
  const imgRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryCountRef = useRef(0);

  useEffect(() => () => {
    if (imgRetryTimerRef.current) clearTimeout(imgRetryTimerRef.current);
  }, []);

  const isHe = locale === 'he';
  const isMystery = jersey.type === 'mystery';
  const mystery = isMystery ? MYSTERY_ACCENT[jersey.id] : null;
  const info = getKitInfo(jersey, locale);
  const title = isMystery ? (isHe ? mystery?.labelHe ?? jersey.teamName : mystery?.labelEn ?? info.title) : info.title;
  const href = `/${locale}/product/${jersey.id}`;
  const backImage = !isMystery ? jersey.additionalImages?.[0] : undefined;

  const sizes: string[] = jersey.type === 'kids'
    ? [...KIDS_SIZES]
    : jersey.availableSizes.length > 0 ? jersey.availableSizes : ['S', 'M', 'L', 'XL', 'XXL'];

  const parts = isMystery
    ? [isHe ? 'חולצה אחת' : 'One shirt', isHe ? 'מידה לבחירתך' : 'Your choice of size']
    : kitLineParts(info, sizes, locale);

  // Re-try when connectivity returns.
  useEffect(() => {
    if (isMystery) return;
    const onOnline = () => { retryCountRef.current = 0; setImgRetry(0); setImgError(false); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [isMystery]);

  // Bounded retry (2 attempts with backoff) through the same /api/img loader.
  const handleImgError = useCallback(() => {
    if (retryCountRef.current >= 2) { setImgError(true); return; }
    const next = retryCountRef.current + 1;
    retryCountRef.current = next;
    if (imgRetryTimerRef.current) clearTimeout(imgRetryTimerRef.current);
    imgRetryTimerRef.current = setTimeout(() => setImgRetry(next), 400 * next);
  }, []);

  const handleFavorite = useCallback(() => {
    const was = useFavoritesStore.getState().isFavorite(jersey.id);
    toggleFavorite(jersey.id);
    toast({
      title: was ? (isHe ? 'הוסר מהמועדפים' : 'Removed from favourites') : (isHe ? 'נשמר במועדפים' : 'Saved to favourites'),
      variant: 'info',
    });
    try { recordInteraction(jersey.id, 'like'); } catch {}
  }, [jersey.id, toggleFavorite, recordInteraction, toast, isHe]);

  const handleSizeSelect = useCallback((size: string) => {
    addItem(jersey, size as Size);
    setQuickOpen(false);
    toast({ title: isHe ? 'נוסף לסל' : 'Added to cart', description: `${title} · ${size}`, variant: 'success' });
    try {
      recordCartAdd(jersey.id);
      recordInteraction(jersey.id, 'cart');
      trackAddToCart(jersey, 1, jersey.price);
    } catch {}
  }, [jersey, addItem, recordCartAdd, recordInteraction, toast, isHe, title]);

  const frontSrc = imgRetry > 0
    ? `${jersey.imageUrl}${jersey.imageUrl.includes('?') ? '&' : '?'}r=${imgRetry}`
    : jersey.imageUrl;
  const sizesAttr = imageSizes ?? '(max-width: 768px) 50vw, 25vw';

  const onWellScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    setSlide(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)));
  };

  const fav = hydrated && isFav;

  return (
    <article className={cn('group relative', className)}>
      {/* Photo well: one ratio, one neutral ground, contained so every supplier shot sits the same. */}
      {isMystery ? (
        <Link href={href} tabIndex={-1} aria-hidden="true" className="relative flex aspect-[4/5] items-center justify-center bg-surface p-6">
          <span className="t-h2 text-center text-text [font-stretch:75%]">{title}</span>
        </Link>
      ) : (
        <div
          className={cn(
            'relative aspect-[4/5] bg-surface overflow-hidden',
            backImage && 'flex overflow-x-auto snap-x snap-mandatory scrollbar-hide [@media(hover:hover)]:block [@media(hover:hover)]:overflow-hidden',
          )}
          onScroll={backImage ? onWellScroll : undefined}
        >
          <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block w-full h-full shrink-0 snap-center">
            {imgError || !jersey.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/placeholder-jersey.svg" alt="" className="absolute inset-0 w-full h-full object-contain p-[12%]" />
            ) : (
              <Image
                src={frontSrc}
                alt={title}
                fill
                sizes={sizesAttr}
                quality={imageQuality ?? 70}
                className={IMG_CLS}
                priority={priority}
                fetchPriority={priority ? 'high' : undefined}
                onError={handleImgError}
              />
            )}
          </Link>
          {backImage && (
            <Link
              href={href}
              tabIndex={-1}
              aria-hidden="true"
              className="relative block w-full h-full shrink-0 snap-center bg-surface [@media(hover:hover)]:absolute [@media(hover:hover)]:inset-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100 transition-opacity duration-150"
            >
              <Image src={backImage} alt="" fill sizes={sizesAttr} quality={imageQuality ?? 70} className={IMG_CLS} loading="lazy" />
            </Link>
          )}
        </div>
      )}

      {backImage && (
        <div className="flex gap-1 justify-center pt-2 [@media(hover:hover)]:hidden" aria-hidden="true">
          <span className={cn('w-1.5 h-0.5', slide === 0 ? 'bg-inverse' : 'bg-border')} />
          <span className={cn('w-1.5 h-0.5', slide === 1 ? 'bg-inverse' : 'bg-border')} />
        </div>
      )}

      <div className="pt-2 flex flex-col gap-1">
        <div className="flex items-start gap-1">
          <h3 className="t-title text-text line-clamp-2 flex-1 min-w-0">
            <Link href={href} className="hover:underline underline-offset-4">{title}</Link>
          </h3>
          <button
            type="button"
            onClick={handleFavorite}
            aria-pressed={fav}
            aria-label={isHe ? `שמירה במועדפים: ${title}` : `Save to favourites: ${title}`}
            className="shrink-0 w-11 h-11 -mt-2.5 -me-2 flex items-center justify-center text-text hover:bg-surface"
          >
            <Heart className="w-5 h-5" fill={fav ? 'currentColor' : 'none'} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <KitLine parts={parts} />

        <div className="flex items-center justify-between gap-2 min-h-[24px]">
          <Price value={jersey.price} className="text-text" />
          {!isMystery && (
            <button
              type="button"
              onClick={() => setQuickOpen((v) => !v)}
              aria-expanded={quickOpen}
              className="hidden lg:inline-flex t-meta h-8 items-center text-text underline underline-offset-4 hover:no-underline"
            >
              {isHe ? 'הוספה' : 'Add'}
            </button>
          )}
        </div>

        {quickOpen && !isMystery && (
          <div className="hidden lg:flex flex-wrap gap-1" role="group" aria-label={isHe ? 'בחרו מידה' : 'Choose a size'}>
            {sizes.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => handleSizeSelect(s)}
                className="t-meta min-w-9 h-9 px-2 border border-border bg-bg text-text tabular-nums hover:border-border-strong"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
});
