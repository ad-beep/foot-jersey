'use client';

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useCartStore } from '@/stores/cart-store';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useAnalyticsStore } from '@/stores/analytics-store';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Price } from '@/components/ui/price';
import { ProductGallery } from '@/components/product/ProductGallery';
import { SizeSelector, type SizeSelectorHandle } from '@/components/product/SizeSelector';
import { CustomizationOptions } from '@/components/product/CustomizationOptions';
import { SizeGuideDialog } from '@/components/product/SizeGuideDialog';
import { Recommendations } from '@/components/product/Recommendations';
import { StockAlertModal } from '@/components/product/StockAlertModal';
import { ReviewList, useProductReviews } from '@/components/product/ReviewList';
import { KitLine } from '@/components/product/ProductCard';
import { calculateCustomizationPrice } from '@/lib/utils';
import { CATEGORIES, KIDS_SIZES, PRICES, QUANTITY_DISCOUNT_TIERS, SHIPPING_POLICY } from '@/lib/constants';
import { trackViewItem, trackAddToCart } from '@/lib/analytics-events';
import { MYSTERY_ACCENT } from '@/lib/mystery-jerseys';
import { getKitInfo, kitLineParts, kitLabel, formatSizeRange } from '@/lib/kit-line';
import { getArrivalWindow, formatArrival } from '@/lib/arrival';
import { STORE, whatsappUrl } from '@/config/store';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { SITE_URL } from '@/lib/constants';
import { TrustPoints } from '@/components/trust/TrustPoints';
import type { Jersey, Size, CartCustomization } from '@/types';

const DEFAULT_CUSTOMIZATION: CartCustomization = {
  customName: '',
  customNumber: '',
  hasPatch: false,
  patchText: '',
  hasPants: false,
  isPlayerVersion: false,
};

interface ProductPageClientProps {
  productId: string;
  initialJersey: Jersey;
  initialJerseys: Jersey[];
}

/**
 * Price per shirt by quantity, from QUANTITY_DISCOUNT_TIERS and the free-shipping rule.
 * Rounded UP to whole shekels: the cart floors the order-level discount, so the real
 * per-shirt charge is never above the number shown here.
 */
function priceLadder(base: number) {
  const free = SHIPPING_POLICY.freeShippingMinItems;
  const tiers = [...QUANTITY_DISCOUNT_TIERS];
  const rows: { from: number; to: number | null; price: number; percent: number; freeShip: boolean }[] = [];
  if (free > 1) rows.push({ from: 1, to: free - 1, price: base, percent: 0, freeShip: false });
  rows.push({ from: free, to: (tiers[0]?.minItems ?? 0) - 1 || null, price: base, percent: 0, freeShip: true });
  tiers.forEach((t, i) => {
    const next = tiers[i + 1];
    rows.push({ from: t.minItems, to: next ? next.minItems - 1 : null, price: Math.ceil((base * (100 - t.percent)) / 100), percent: t.percent, freeShip: true });
  });
  return rows;
}

export function ProductPageClient({ productId, initialJersey, initialJerseys }: ProductPageClientProps) {
  const { locale } = useLocale();
  const hydrated = useHydration();
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const isFav = useFavoritesStore((s) => s.isFavorite(productId));
  const toggleFavorite = useFavoritesStore((s) => s.toggleFavorite);
  const recordView = useAnalyticsStore((s) => s.recordView);
  const recordCartAdd = useAnalyticsStore((s) => s.recordCartAdd);
  const recordInteraction = useAnalyticsStore((s) => s.recordInteraction);
  const { toast } = useToast();
  const isHe = locale === 'he';

  const jersey = useMemo(() => initialJerseys.find((j) => j.id === productId) ?? initialJersey, [initialJerseys, productId, initialJersey]);
  const isMystery = jersey.type === 'mystery';
  const reviews = useProductReviews(jersey.id);

  const [selectedSize, setSelectedSize] = useState<Size | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [customization, setCustomization] = useState<CartCustomization>(DEFAULT_CUSTOMIZATION);
  const [nameNumberOpen, setNameNumberOpen] = useState(false);
  const [patchOpen, setPatchOpen] = useState(false);
  const [patchError, setPatchError] = useState(false);
  const [nameNumberError, setNameNumberError] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [stockAlertSize, setStockAlertSize] = useState<Size | null>(null);
  const [arrival, setArrival] = useState<string | null>(null);
  const [showSticky, setShowSticky] = useState(false);
  const sizeRef = useRef<SizeSelectorHandle>(null);
  const sizeBlockRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  // Arrival range uses the visitor's "today", so it is computed after hydration only.
  useEffect(() => {
    setArrival(formatArrival(getArrivalWindow(new Date(), STORE.leadTimeDays), locale));
  }, [locale]);

  // Sticky bar only once the main CTA has scrolled away above the viewport.
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    recordView(jersey.id, 0);
    recordInteraction(jersey.id, 'view');
    trackViewItem(jersey, jersey.price);
  }, [jersey.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasNameNumber = isMystery ? nameNumberOpen : !!(customization.customName || customization.customNumber);
  const extras = calculateCustomizationPrice({
    hasNameNumber,
    hasPatch: customization.hasPatch,
    hasPants: customization.hasPants,
    isPlayerVersion: customization.isPlayerVersion,
  });
  const totalPrice = jersey.price + extras;

  const info = getKitInfo(jersey, locale);
  const mystery = isMystery ? MYSTERY_ACCENT[jersey.id] : null;
  const title = isMystery ? (isHe ? mystery?.labelHe : mystery?.labelEn) ?? info.title : info.title;
  const league = CATEGORIES.find((c) => c.slug === jersey.league);
  const leagueName = league ? (isHe ? league.labelHe : league.labelEn) : null;
  const images = [jersey.imageUrl, ...jersey.additionalImages].filter(Boolean);

  const onSelectSize = useCallback((s: Size) => { setSelectedSize(s); setSizeError(false); }, []);

  const handleAddToCart = useCallback(() => {
    if (!selectedSize) {
      setSizeError(true);
      sizeBlockRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      sizeRef.current?.focusFirst();
      return;
    }
    if (!isMystery && nameNumberOpen && !customization.customName.trim() && !customization.customNumber.trim()) {
      setNameNumberError(true);
      document.getElementById('opt-name-text')?.focus();
      return;
    }
    if (!isMystery && customization.hasPatch && !customization.patchText.trim()) {
      setPatchError(true);
      document.getElementById('opt-patch-text')?.focus();
      return;
    }
    setNameNumberError(false);
    setPatchError(false);
    // Mystery boxes take name/number with no text; a placeholder makes the cart count the +₪10.
    const cartCustomization = isMystery && nameNumberOpen ? { ...customization, customName: '+name', customNumber: '' } : customization;
    addItem(jersey, selectedSize, cartCustomization);
    recordCartAdd(jersey.id);
    recordInteraction(jersey.id, 'cart');
    trackAddToCart(jersey, 1, totalPrice);
    toast({ title: isHe ? 'נוסף לסל' : 'Added to cart', description: `${title} · ${selectedSize}`, variant: 'success' });
  }, [jersey, selectedSize, customization, nameNumberOpen, isMystery, totalPrice, addItem, recordCartAdd, recordInteraction, toast, isHe, title]);

  const handleToggleFavorite = useCallback(() => {
    const was = useFavoritesStore.getState().isFavorite(productId);
    toggleFavorite(productId);
    recordInteraction(productId, 'like');
    toast({ title: was ? (isHe ? 'הוסר מהמועדפים' : 'Removed from favourites') : (isHe ? 'נשמר במועדפים' : 'Saved to favourites'), variant: 'info' });
  }, [productId, toggleFavorite, recordInteraction, toast, isHe]);

  // ── copy pieces ──────────────────────────────────────────────────────────
  const c = PRICES.customization;
  const extraParts: string[] = [];
  if (hasNameNumber) extraParts.push(`${isHe ? 'שם ומספר' : 'name and number'} ₪${c.nameAndNumber}`);
  if (customization.hasPatch) extraParts.push(`${isHe ? "פאצ'" : 'patch'} ₪${c.patch}`);
  if (customization.isPlayerVersion) extraParts.push(`${isHe ? 'גרסת שחקן' : 'player version'} ₪${c.playerVersion}`);
  if (customization.hasPants) extraParts.push(`${isHe ? 'מכנסיים' : 'shorts'} ₪${c.pants}`);

  const ladder = priceLadder(jersey.price);
  const inCart = hydrated ? cartCount : 0;
  const free = SHIPPING_POLICY.freeShippingMinItems;
  const nextTier = QUANTITY_DISCOUNT_TIERS.find((t) => t.minItems > inCart);
  let cartLine: string | null = null;
  if (inCart > 0 && inCart < free) {
    const k = free - inCart;
    cartLine = isHe
      ? `בסל: ${inCart}. ${k === 1 ? 'עוד חולצה אחת' : `עוד ${k} חולצות`} ומשלוח חינם.`
      : `In your cart: ${inCart}. ${k === 1 ? 'One more shirt' : `${k} more shirts`} and shipping is free.`;
  } else if (inCart >= free && nextTier) {
    const k = nextTier.minItems - inCart;
    cartLine = isHe
      ? `בסל: ${inCart}. ${k === 1 ? 'עוד חולצה אחת' : `עוד ${k} חולצות`} ו-${nextTier.percent}% הנחה.`
      : `In your cart: ${inCart}. ${k === 1 ? 'One more shirt' : `${k} more shirts`} for ${nextTier.percent}% off.`;
  }

  const ledger: { k: string; v: string }[] = [];
  if (info.season) ledger.push({ k: isHe ? 'עונה' : 'Season', v: info.season });
  if (info.kit) ledger.push({ k: isHe ? 'סוג' : 'Kit', v: kitLabel(info.kit, locale) });
  ledger.push({ k: isHe ? 'גרסה' : 'Version', v: info.version === 'player' ? (isHe ? 'גרסת שחקן' : 'Player version') : (isHe ? 'גרסת אוהד' : 'Fan version') });
  ledger.push({ k: isHe ? 'שרוול' : 'Sleeve', v: info.longSleeve ? (isHe ? 'ארוך' : 'Long') : (isHe ? 'קצר' : 'Short') });
  if (leagueName) ledger.push({ k: isHe ? 'ליגה' : 'League', v: leagueName });
  const sizesForLedger: string[] = jersey.type === 'kids' ? [...KIDS_SIZES] : jersey.availableSizes;
  if (sizesForLedger.length) ledger.push({ k: isHe ? 'מידות' : 'Sizes', v: formatSizeRange(sizesForLedger) });

  const boxFacts = isMystery ? STORE.mysteryBoxes[jersey.id] : undefined;
  const canList = boxFacts ? (isHe ? boxFacts.canHe : boxFacts.canEn) : mystery ? (isHe ? mystery.insideHe : mystery.insideEn) : [];
  const cannotList = boxFacts ? (isHe ? boxFacts.cannotHe : boxFacts.cannotEn) : [];

  const crumbs = isMystery
    ? [{ label: isHe ? 'בית' : 'Home', href: `/${locale}` }, { label: isHe ? 'קופסת הפתעה' : 'Mystery box', href: `/${locale}/mystery-box` }]
    : [{ label: isHe ? 'בית' : 'Home', href: `/${locale}` }, ...(league ? [{ label: leagueName!, href: `/${locale}/category/${league.slug}` }] : [])];

  const fav = hydrated && isFav;
  const ctaLabel = (
    <>
      {isHe ? 'הוספה לסל' : 'Add to cart'} · <bdi dir="ltr">₪{totalPrice}</bdi>
    </>
  );

  return (
    <div className="pb-24 md:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-4 md:pt-8">
        <nav aria-label={isHe ? 'פירורי לחם' : 'Breadcrumb'} className="t-meta text-text-muted mb-4">
          <ol className="flex flex-wrap items-center gap-1">
            {crumbs.map((cr, i) => (
              <li key={cr.href} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true">/</span>}
                <Link href={cr.href} className="underline-offset-4 hover:underline hover:text-text">{cr.label}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="lg:grid lg:grid-cols-[55fr_45fr] lg:gap-12">
          {/* Gallery */}
          <div className="mb-6 lg:mb-0 -mx-4 md:mx-0">
            {isMystery ? (
              <div className="aspect-[4/5] bg-surface p-6 md:p-10 flex flex-col justify-end gap-6">
                <p className="t-h1 text-text">{title}</p>
                {canList.length > 0 && (
                  <div>
                    <h2 className="t-label text-text mb-2">{isHe ? 'מה יכול להגיע' : 'What you can get'}</h2>
                    <ul className="t-body text-text list-disc ps-5">{canList.map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                )}
                {cannotList.length > 0 && (
                  <div>
                    <h2 className="t-label text-text mb-2">{isHe ? 'מה לא יגיע' : 'What you won’t get'}</h2>
                    <ul className="t-body text-text list-disc ps-5">{cannotList.map((x) => <li key={x}>{x}</li>)}</ul>
                  </div>
                )}
              </div>
            ) : (
              <ProductGallery images={images} alt={title} />
            )}
          </div>

          {/* Info column */}
          <div className="flex flex-col gap-6">
            <div>
              <div className="flex items-start gap-2">
                <h1 className="t-h1 text-text flex-1">{title}</h1>
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  aria-pressed={fav}
                  aria-label={isHe ? 'שמירה במועדפים' : 'Save to favourites'}
                  className="shrink-0 w-11 h-11 -me-2 flex items-center justify-center text-text hover:bg-surface"
                >
                  <Heart className="w-5 h-5" fill={fav ? 'currentColor' : 'none'} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              {!isMystery && <KitLine parts={kitLineParts(info, null, locale, { longVersion: true })} className="mt-2 whitespace-normal" />}
              <div className="mt-4 flex items-baseline gap-4 flex-wrap">
                <Price value={jersey.price} size="t-price-lg" className="text-text" />
                {reviews.count > 0 && reviews.avg !== null && (
                  <a href="#reviews" className="t-meta text-text underline underline-offset-4 hover:no-underline">
                    <bdi dir="ltr">{reviews.avg.toFixed(1)}</bdi> · <bdi dir="ltr">{reviews.count}</bdi> {isHe ? (reviews.count === 1 ? 'ביקורת' : 'ביקורות') : reviews.count === 1 ? 'review' : 'reviews'}
                  </a>
                )}
              </div>
            </div>

            {/* Size */}
            <div ref={sizeBlockRef} className="scroll-mt-28">
              <div className="flex items-center justify-between mb-2">
                <span id="size-label" className="t-label text-text">{isHe ? 'מידה' : 'Size'}</span>
                <button type="button" onClick={() => setGuideOpen(true)} className="t-meta h-11 -me-1 px-1 text-text underline underline-offset-4 hover:no-underline">
                  {isHe ? 'מדריך מידות' : 'Size guide'}
                </button>
              </div>
              <SizeSelector
                ref={sizeRef}
                availableSizes={jersey.availableSizes}
                selectedSize={selectedSize}
                onSelect={onSelectSize}
                jerseyType={jersey.type}
                error={sizeError}
                labelledBy="size-label"
                onOutOfStockClick={(s) => setStockAlertSize(s)}
              />
            </div>

            <CustomizationOptions
              customization={customization}
              onChange={(cz) => { setCustomization(cz); setNameNumberError(false); setPatchError(false); }}
              jersey={jersey}
              nameNumberOpen={nameNumberOpen}
              setNameNumberOpen={setNameNumberOpen}
              patchOpen={patchOpen}
              setPatchOpen={setPatchOpen}
              patchError={patchError}
              nameNumberError={nameNumberError}
              hideTextInputs={isMystery}
            />

            <div ref={ctaRef} className="flex flex-col gap-2">
              {extras > 0 && (
                <p className="t-body text-text">
                  {isHe ? 'סה״כ' : 'Total'} <bdi dir="ltr">₪{totalPrice}</bdi>{' '}
                  <span className="text-text-muted">
                    ({isHe ? 'חולצה' : 'shirt'} <bdi dir="ltr">₪{jersey.price}</bdi> + {extraParts.map((p, i) => <span key={p}>{i > 0 && ' + '}<bdi>{p}</bdi></span>)})
                  </span>
                </p>
              )}
              <Button size="lg" onClick={handleAddToCart} className="w-full">{ctaLabel}</Button>
            </div>

            <div className="flex flex-col gap-1">
              <p className="t-body text-text min-h-[1.65em]">
                {arrival && (isHe ? <>צפי הגעה: <bdi>{arrival}</bdi></> : <>Estimated arrival: <bdi>{arrival}</bdi></>)}
              </p>
              <p className="t-meta text-text-muted">
                {isHe
                  ? `כל חולצה מיוצרת ומודפסת אחרי שהזמנתם. זה מה שלוקח ${SHIPPING_POLICY.deliveryTime.min}–${SHIPPING_POLICY.deliveryTime.max} שבועות.`
                  : `Every shirt is made and printed after you order. That's what takes ${SHIPPING_POLICY.deliveryTime.min}–${SHIPPING_POLICY.deliveryTime.max} weeks.`}
              </p>
            </div>

            <a
              href={whatsappUrl(isHe ? `היי, יש לי שאלה על ${title}
${SITE_URL}/${locale}/product/${jersey.id}` : `Hi, I have a question about ${title}
${SITE_URL}/${locale}/product/${jersey.id}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="t-label inline-flex items-center gap-2 h-11 text-text underline underline-offset-4 hover:no-underline"
            >
              <WhatsAppIcon className="w-5 h-5" />
              {isHe ? 'שאלה על החולצה? כתבו לנו בוואטסאפ' : 'Question about this shirt? Message us on WhatsApp'}
            </a>

            <TrustPoints locale={locale} compact className="border-t border-border pt-4" />

            <div className="border-t border-border pt-4">
              <p className="t-body text-text">
                {isHe
                  ? <>משלוח <bdi dir="ltr">₪{PRICES.shippingFlat}</bdi>. חינם מ-<bdi dir="ltr">{free}</bdi> חולצות.</>
                  : <>Shipping <bdi dir="ltr">₪{PRICES.shippingFlat}</bdi>. Free from <bdi dir="ltr">{free}</bdi> shirts.</>}
              </p>
              <h2 className="t-label text-text mt-4 mb-2">{isHe ? 'מחיר לפי כמות' : 'Price by quantity'}</h2>
              <dl className="t-body tabular-nums">
                {ladder.map((r) => (
                  <div key={r.from} className="flex justify-between gap-4 py-2 border-b border-border">
                    <dt className="text-text">
                      <bdi dir="ltr">{r.to ? `${r.from}–${r.to}` : `${r.from}+`}</bdi> {isHe ? 'חולצות' : 'shirts'}
                    </dt>
                    <dd className="text-text text-end">
                      <bdi dir="ltr">₪{r.price}</bdi>
                      {r.percent > 0 && <span className="text-text-muted"> (<bdi dir="ltr">{r.percent}%</bdi>)</span>}
                      <span className="text-text-muted">
                        {' · '}
                        {r.freeShip ? (isHe ? 'משלוח חינם' : 'free shipping') : (isHe ? '+ משלוח' : '+ shipping')}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="t-micro text-text-muted mt-2">{isHe ? 'לחולצה, לפני תוספות' : 'Per shirt, before extras'}</p>
              {cartLine && <p className="t-meta text-text mt-2">{cartLine}</p>}
            </div>

            <div className="border-t border-border pt-4">
              <p className="t-body text-text">{STORE.returns.damaged[locale]}</p>
              <Link href={`/${locale}/refund`} className="t-label inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
                {isHe ? 'מדיניות החלפות' : 'Exchange policy'}
              </Link>
            </div>

            {!isMystery && (
              <div className="border-t border-border pt-4">
                <h2 className="t-label text-text mb-2">{isHe ? 'פרטי החולצה' : 'Shirt details'}</h2>
                <dl className="t-body">
                  {ledger.map((row) => (
                    <div key={row.k} className="flex justify-between gap-4 py-2 border-b border-border">
                      <dt className="text-text-muted">{row.k}</dt>
                      <dd className="text-text tabular-nums text-end"><bdi>{row.v}</bdi></dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 md:mt-12">
          <ReviewList jerseyId={jersey.id} jerseyName={title} data={reviews} />
          <Recommendations currentJersey={jersey} allJerseys={initialJerseys} />
        </div>
      </div>

      <SizeGuideDialog open={guideOpen} onOpenChange={setGuideOpen} kids={jersey.type === 'kids'} locale={locale} />
      <StockAlertModal
        open={stockAlertSize !== null}
        onClose={() => setStockAlertSize(null)}
        jerseyId={jersey.id}
        jerseyName={title}
        size={stockAlertSize}
      />

      {/* Mobile sticky bar: appears only after the main button has scrolled away. */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-bg border-t border-border transition-transform duration-150 ${showSticky ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-hidden={!showSticky}
      >
        <div className="flex items-center gap-3 px-4 h-16">
          <div className="flex-1 min-w-0">
            <p className="t-meta text-text truncate">
              {selectedSize ? (isHe ? <>מידה: <bdi dir="ltr">{selectedSize}</bdi></> : <>Size: <bdi dir="ltr">{selectedSize}</bdi></>) : isHe ? 'בחרו מידה' : 'Choose a size'}
            </p>
            <Price value={totalPrice} className="text-text" />
          </div>
          <Button onClick={handleAddToCart} className="shrink-0" tabIndex={showSticky ? 0 : -1}>{isHe ? 'הוספה לסל' : 'Add to cart'}</Button>
        </div>
      </div>
    </div>
  );
}
