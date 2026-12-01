// src/app/[locale]/order-confirmed/client.tsx
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useLocale } from '@/hooks/useLocale';
import { SITE_NAME } from '@/lib/constants';
import { trackPurchase } from '@/lib/analytics-events';
import { Loader2, CheckCircle2, Clock, ShoppingBag } from 'lucide-react';
import { Recommendations } from '@/components/product/Recommendations';
import type { Jersey } from '@/types';
import { whatsappUrl } from '@/config/store';

interface OrderItem {
  jerseyId: string;
  teamName: string;
  imageUrl: string;
  size: string;
  quantity: number;
  totalPrice: number;
  customization?: {
    customName?: string;
    customNumber?: string;
    patchText?: string;
    isPlayerVersion?: boolean;
    hasPants?: boolean;
  };
}

interface Order {
  id: string;
  orderNumber?: number;
  items: OrderItem[];
  shippingInfo: {
    name: string;
    phone: string;
    email: string;
    street: string;
    city: string;
    zip: string;
    country: string;
    notes?: string;
  };
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  total: number;
  shipping: number;
  discountAmount?: number;
  discountCode?: string;
  currency: string;
  status: string;
  createdAt: number | null;
}

export function OrderConfirmedClient({ allJerseys = [] }: { allJerseys?: Jersey[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale } = useLocale();
  const isHe = locale === 'he';

  const orderId = searchParams.get('orderId');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  // Prevent back button from returning to the payment form
  useEffect(() => {
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!orderId) {
      router.replace(`/${locale}`);
      return;
    }

    // We got an orderId from the /api/orders 201 response, so the order DID save
    // on the server. Firestore client-side reads can lag a bit (network, cold
    // starts, replica propagation). Keep retrying patiently rather than scaring
    // the customer — only stop after a real timeout (~30s), and only show the
    // softer "try again" screen on genuine read failures.
    let attempts = 0;
    const MAX_ATTEMPTS = 20;
    const RETRY_DELAY_MS = 1500;
    let cancelled = false;

    function tryFetch() {
      if (cancelled) return;
      attempts += 1;
      fetch(`/api/orders/${encodeURIComponent(orderId!)}`)
        .then(async (res) => {
          if (cancelled) return;
          if (res.ok) {
            const data = await res.json();
            setOrder(data.order as Order);
            setLoading(false);
          } else if (res.status === 404 && attempts < MAX_ATTEMPTS) {
            // Read replicas can lag right after creation — keep retrying.
            setTimeout(tryFetch, RETRY_DELAY_MS);
          } else {
            setLoading(false);
            setFetchError(true);
          }
        })
        .catch(() => {
          if (cancelled) return;
          if (attempts < MAX_ATTEMPTS) {
            setTimeout(tryFetch, RETRY_DELAY_MS);
          } else {
            setLoading(false);
            setFetchError(true);
          }
        });
    }

    tryFetch();
    return () => {
      cancelled = true;
    };
  }, [orderId, locale, router]);

  // GA4: fire the purchase event once per order (dedup across retries/re-mounts).
  useEffect(() => {
    if (!order || !orderId) return;
    const key = `purchase_tracked_${orderId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    trackPurchase({
      orderId,
      value: order.total,
      shipping: order.shipping,
      coupon: order.discountCode || undefined,
      items: (order.items || []).map((it) => ({
        item_id: it.jerseyId,
        item_name: it.teamName || it.jerseyId,
        price: it.totalPrice,
        quantity: it.quantity,
      })),
    });
  }, [order, orderId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-6 text-center" style={{ backgroundColor: 'var(--bg)' }}>
        <div
          className="flex items-center mb-5"
          style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
        >
          <CheckCircle2 className="w-8 h-8" style={{ color: 'var(--text)' }} />
        </div>
        <p className="text-lg font-bold text-text mb-1.5" style={{  }}>
          {isHe ? 'התשלום התקבל.' : 'Payment received.'}
        </p>
        <div className="flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--text)' }} />
          <span className="text-sm">{isHe ? 'מסיימים את ההזמנה שלך…' : 'Finalizing your order…'}</span>
        </div>
      </div>
    );
  }

  if (fetchError || !order) {
    const supportRef = orderId ? orderId.slice(0, 8).toUpperCase() : null;
    return (
      <div style={{ backgroundColor: 'var(--bg)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
        <div style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, backgroundColor: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px' }}>
            <Clock style={{ width: 28, height: 28, color: 'var(--text)' }} />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>
            {isHe ? 'ההזמנה בטעינה' : 'Loading your order'}
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.7, marginBottom: 20 }}>
            {isHe
              ? 'אנחנו עדיין טוענים את פרטי ההזמנה שלך. רענן את הדף בעוד רגע — אם תקבל אימייל אישור, ההזמנה נשמרה בהצלחה.'
              : 'We\'re still loading your order details. Please refresh in a moment — if you receive a confirmation email, your order is safely saved.'}
          </p>
          {supportRef && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, backgroundColor: 'var(--surface)', border: '1px solid var(--border)', padding: '8px 20px', fontSize: 13, color: 'var(--text)', marginBottom: 24 }}>
              {isHe ? 'קוד הזמנה:' : 'Order ref:'} {supportRef}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              onClick={() => window.location.reload()}
              style={{ display: 'block', backgroundColor: 'var(--inverse)', color: 'var(--on-inverse)', fontSize: 14, fontWeight: 700, padding: '13px 20px', border: 'none', cursor: 'pointer' }}
            >
              {isHe ? 'רענן' : 'Refresh'}
            </button>
            <Link
              href={`/${locale}`}
              style={{ display: 'block', backgroundColor: 'transparent', color: 'var(--text-muted)', fontSize: 13, padding: '10px', textDecoration: 'none' }}
            >
              {isHe ? 'חזור לדף הבית' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isBit = order.paymentMethod === 'bit';
  const isPending = isBit && order.status === 'pending_bit_approval';
  const firstName = order.shippingInfo.name?.split(' ')[0] || order.shippingInfo.name;
  const orderRef = order.id.slice(0, 8).toUpperCase();

  // ── colour tokens (inline so no CSS vars needed in inline styles)
  const gold = 'var(--text)';
  const goldFaint = 'var(--surface)';
  const goldBorder = 'var(--border)';
  const amber = 'var(--text)';
  const amberFaint = 'var(--surface)';
  const amberBorder = 'var(--border)';

  const heroAccentBg   = isPending ? amberFaint  : goldFaint;
  const heroAccentBord = isPending ? amberBorder : goldBorder;
  const heroIconColor  = isPending ? amber        : gold;
  const sectionBg      = isPending ? amberFaint  : goldFaint;
  const sectionBord    = isPending ? amberBorder : goldBorder;
  const sectionLabel   = isPending ? amber        : gold;

  return (
    <div style={{ backgroundColor: 'var(--bg)', minHeight: '100vh', padding: '40px 16px' }}>

      {/* Nav */}
      <div style={{ maxWidth: 680, margin: '0 auto 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href={`/${locale}`} style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)', textDecoration: 'none' }}>
          Foot<span style={{ color: gold }}>Jersey</span>
        </Link>
        <Link href={`/${locale}/discover`} style={{ fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}>
          {isHe ? '→ המשך קנייה' : '← Continue Shopping'}
        </Link>
      </div>

      {/* Card */}
      <div style={{ maxWidth: 680, margin: '0 auto', backgroundColor: 'var(--surface)', border: '1px solid var(--border)', overflow: 'hidden' }}>

        {/* Hero */}
        <div style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '40px 32px 36px', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, backgroundColor: heroAccentBg, border: `2px solid ${heroAccentBord}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            {isPending
              ? <Clock style={{ width: 28, height: 28, color: amber }} />
              : <CheckCircle2 style={{ width: 28, height: 28, color: gold }} />
            }
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>
            {isPending
              ? (isHe ? 'ההזמנה התקבלה!' : 'Order Received!')
              : (isHe ? 'ההזמנה אושרה!' : 'Order Confirmed!')}
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
            {isPending
              ? (isHe ? `תודה, ${firstName}! ממתינים לאישור תשלום BIT.` : `Thanks, ${firstName}! We're waiting to confirm your BIT payment.`)
              : (isHe ? `תודה, ${firstName}! התשלום בוצע בהצלחה.` : `Thanks, ${firstName}! Your payment was successful.`)}
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, backgroundColor: goldFaint, border: `1px solid ${goldBorder}`, padding: '6px 16px', fontSize: 13, color: gold }}>
            {isHe ? 'הזמנה' : 'Order'} #{orderRef}
            {order.orderNumber && <span style={{ color: 'var(--text-muted)' }}> · #{order.orderNumber}</span>}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '28px 32px' }}>

          {/* Email notice */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, backgroundColor: sectionBg, border: `1px solid ${sectionBord}`, padding: '12px 16px', marginBottom: 24, fontSize: 13, color: isPending ? 'var(--text)' : 'var(--text)' }}>
                        <span>
              {isPending
                ? (isHe ? 'נשלח אליך אימייל עם פרטי ההמתנה ל-' : 'A confirmation email has been sent to ')
                : (isHe ? 'הקבלה נשלחה ל-' : 'Receipt sent to ')}
              <strong style={{ color: isPending ? amber : gold }}>{order.shippingInfo.email}</strong>
            </span>
          </div>

          {/* Items */}
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12 }}>
            {isHe ? 'פריטים' : 'Your Order'}
          </div>
          <div style={{ marginBottom: 24 }}>
            {order.items.map((item, i) => {
              const customParts: string[] = [];
              if (item.customization?.customName) customParts.push(`#${item.customization.customNumber || ''} ${item.customization.customName}`.trim());
              if (item.customization?.isPlayerVersion) customParts.push(isHe ? 'גרסת שחקן' : 'Player Version');
              if (item.customization?.patchText) customParts.push(item.customization.patchText);
              if (item.customization?.hasPants) customParts.push(isHe ? 'מכנסיים' : 'Pants');
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 0', borderBottom: i < order.items.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <div style={{ width: 52, height: 52, backgroundColor: 'var(--surface)', border: '1px solid var(--border)', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.imageUrl
                      ? <Image src={item.imageUrl} alt={item.teamName} width={52} height={52} sizes="52px" quality={60} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <ShoppingBag style={{ width: 22, height: 22, color: 'var(--text-muted)' }} />
                    }
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginBottom: 3 }}>{item.teamName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{isHe ? 'מידה' : 'Size'} {item.size} · ×{item.quantity}</div>
                    {customParts.length > 0 && (
                      <div style={{ fontSize: 12, color: gold, marginTop: 2 }}>{customParts.join(' · ')}</div>
                    )}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap' }}>₪{item.totalPrice * item.quantity}</div>
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', padding: 16, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', padding: '4px 0' }}>
              <span>{isHe ? 'סכום ביניים' : 'Subtotal'}</span><span style={{  }}>₪{order.subtotal}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-muted)', padding: '4px 0' }}>
              <span>{isHe ? 'משלוח' : 'Shipping'}</span>
              <span style={{  }}>{order.shipping === 0 ? (isHe ? 'חינם' : 'Free') : `₪${order.shipping}`}</span>
            </div>
            {order.discountAmount && order.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: gold, padding: '4px 0' }}>
                <span>{isHe ? 'הנחה' : 'Discount'} {order.discountCode ? `(${order.discountCode})` : ''}</span>
                <span style={{  }}>-₪{order.discountAmount}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700, color: 'var(--text)', padding: '12px 0 4px', marginTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>{isHe ? 'סה"כ ששולם' : 'Total Paid'}</span><span style={{  }}>₪{order.total}</span>
            </div>
          </div>

          {/* Shipping + Payment two-col */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
            <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>{isHe ? 'כתובת משלוח' : 'Ship To'}</div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {order.shippingInfo.name}<br />
                {order.shippingInfo.street}, {order.shippingInfo.city}<br />
                {order.shippingInfo.zip}, {order.shippingInfo.country}
              </p>
            </div>
            <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>{isHe ? 'תשלום' : 'Payment'}</div>
              <div style={{ marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: goldFaint, border: `1px solid ${goldBorder}`, padding: '4px 10px', fontSize: 12, fontWeight: 600, color: gold }}>
                  {isBit ? 'Bit' : order.paymentMethod === 'paypal' ? 'PayPal' : (isHe ? 'כרטיס אשראי' : 'Card')}
                </span>
              </div>
              <p style={{ fontSize: 13, color: isPending ? 'var(--text)' : 'var(--text-muted)' }}>
                {isPending ? (isHe ? 'ממתין לאישור' : 'Awaiting approval') : (isHe ? 'אושר ונקלט' : 'Confirmed & captured')}
              </p>
            </div>
          </div>

          {/* Prominent BIT payment callout — only while awaiting the transfer */}
          {isPending && (
            <div style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', padding: '18px 20px', marginBottom: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: amber, marginBottom: 10 }}>
                {isHe ? 'נשאר להשלים את התשלום ב-Bit' : 'Finish your Bit payment'}
              </div>
              <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6, marginBottom: 12 }}>
                {isHe
                  ? 'אם עדיין לא העברת — פתח את אפליקציית BIT ושלח את הסכום למספר למטה. נאמת את התשלום ידנית ואז נתחיל להכין את ההזמנה.'
                  : "If you haven't transferred yet, open the BIT app and send the amount below to our number. We verify it by hand, then we start preparing your order."}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ flex: '1 1 120px', backgroundColor: 'var(--bg)', padding: '10px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{isHe ? 'סכום' : 'Amount'}</div>
                  <div dir="ltr" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text)' }}>₪{order.total}</div>
                </div>
                <div style={{ flex: '2 1 160px', backgroundColor: 'var(--bg)', padding: '10px 14px', textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>{isHe ? 'מספר BIT' : 'BIT number'}</div>
                  <div dir="ltr" style={{ fontSize: 20, fontWeight: 800, color: amber }}>054-682-0210</div>
                </div>
              </div>
            </div>
          )}

          {/* What's next — full timeline with BIT note + pickup + help + tiktok */}
          {(() => {
            // Build the step list: BIT-pending orders start with a payment-verification step
            type Step = { text: React.ReactNode };
            const steps: Step[] = [];

            if (isBit) {
              steps.push({
                text: isHe
                  ? <><strong style={{ color: 'var(--text)' }}>ודא שביצעת את התשלום ב-BIT</strong> — אם עוד לא העברת, פתח את אפליקציית BIT והעבר את הסכום למספר <span style={{ color: gold }}>054-682-0210</span>. תקבל אימייל קצר ברגע שנאמת את התשלום.</>
                  : <><strong style={{ color: 'var(--text)' }}>Make sure you completed the BIT payment</strong> — if you haven&apos;t transferred yet, open BIT and send the amount to <span style={{ color: gold }}>054-682-0210</span>. You&apos;ll get a short email as soon as we verify your transfer.</>,
              });
            }

            steps.push({
              text: isHe
                ? <><strong style={{ color: 'var(--text)' }}>נשלח תוך כשבוע</strong> — אנחנו מכינים ושולחים את ההזמנה בערך תוך שבוע. ההזמנה מגיעה תוך 2–4 שבועות מהיום. תקבל אימייל ברגע שהחבילה יוצאת לדרך.</>
                : <><strong style={{ color: 'var(--text)' }}>Ships in about a week</strong> — We prep and ship within roughly a week. Total delivery takes 2–4 weeks from today. You&apos;ll get an email the moment your package leaves our hands.</>,
            });

            steps.push({
              text: isHe
                ? <><strong style={{ color: 'var(--text)' }}>הודעה על איסוף</strong> — תקבל הודעה עם פרטים על איך לאסוף את החבילה מנקודת האיסוף הקרובה אליך.</>
                : <><strong style={{ color: 'var(--text)' }}>Pickup notification</strong> — You&apos;ll get a message with details on how to collect your package from your nearest pickup point.</>,
            });

            steps.push({
              text: isHe
                ? <>צריך עזרה במשהו? <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" style={{ color: gold, textDecoration: 'none', fontWeight: 700 }}>פנה אלינו ב-WhatsApp</a> — אנחנו עונים מהר.</>
                : <>Need help with anything? <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" style={{ color: gold, textDecoration: 'none', fontWeight: 700 }}>Message us on WhatsApp</a> — we reply fast.</>,
            });

            steps.push({
              text: isHe
                ? <>אל תשכח לעקוב אחרינו ב-<a href="https://www.tiktok.com/@foot.jerseys4" target="_blank" rel="noopener noreferrer" style={{ color: gold, textDecoration: 'none', fontWeight: 700 }}>TikTok</a> — דרופים חדשים והנחות.</>
                : <>Don&apos;t forget to follow us on <a href="https://www.tiktok.com/@foot.jerseys4" target="_blank" rel="noopener noreferrer" style={{ color: gold, textDecoration: 'none', fontWeight: 700 }}>TikTok</a> for new drops and offers.</>,
            });

            return (
              <div style={{ backgroundColor: sectionBg, border: `1px solid ${sectionBord}`, padding: '18px 20px', marginBottom: 24 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: sectionLabel, marginBottom: 12 }}>
                  {isHe ? 'מה הלאה' : "What's Next"}
                </div>
                {steps.map((step, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: i < steps.length - 1 ? 10 : 0 }}>
                    <div style={{ width: 22, height: 22, backgroundColor: heroAccentBg, border: `1px solid ${heroAccentBord}`, color: heroIconColor, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{step.text}</div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* CTA */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link
              href={`/${locale}/track-order`}
              style={{ flex: '1 1 0', minWidth: 140, textAlign: 'center', backgroundColor: 'transparent', color: gold, fontSize: 14, fontWeight: 700, padding: '12px 20px', textDecoration: 'none', display: 'block', border: `1px solid ${goldBorder}` }}
            >
              {isHe ? 'עקוב אחר ההזמנה' : 'Track Order'}
            </Link>
            <Link
              href={`/${locale}/discover`}
              style={{ flex: '2 1 0', minWidth: 140, textAlign: 'center', backgroundColor: 'var(--inverse)', color: 'var(--on-inverse)', fontSize: 14, fontWeight: 700, padding: '13px 20px', textDecoration: 'none', display: 'block' }}
            >
              {isHe ? 'המשך קנייה' : 'Continue Shopping'}
            </Link>
          </div>

        </div>
      </div>

      {/* ── Post-purchase cross-sell ──────────────────────────────── */}
      {allJerseys.length > 0 && order.items.length > 0 && (() => {
        const firstItemId = order.items[0].jerseyId;
        const currentJersey = allJerseys.find((j) => j.id === firstItemId);
        if (!currentJersey) return null;
        return (
          <div style={{ maxWidth: 680, margin: '32px auto 0' }}>
            <p
              style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', marginBottom: 8 }}
            >
              {isHe ? 'עוד חולצות' : 'More shirts'}
            </p>
            <h2
              style={{ fontSize: 'clamp(1.3rem, 3vw, 1.8rem)', fontWeight: 800, color: 'var(--text)', marginBottom: 16 }}
            >
              {isHe ? 'השלם את המראה' : 'Complete the Look'}
            </h2>
            <Recommendations currentJersey={currentJersey} allJerseys={allJerseys} />
          </div>
        );
      })()}

      <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 24, paddingBottom: 8 }}>
        <Link href={`/${locale}`} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>{SITE_NAME}</Link>
      </div>
    </div>
  );
}
