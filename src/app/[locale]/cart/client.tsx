'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useCartStore } from '@/stores/cart-store';
import { useToast } from '@/components/ui/toast';
import { Price } from '@/components/ui/price';
import { Button } from '@/components/ui/button';
import { CURRENCY_CODE, PRICES } from '@/lib/constants';
import { summarizeCart, type CartSummary } from '@/lib/shipping-split';
import { quantityDiscountPercent, quantityDiscountAmount } from '@/lib/quantity-discount';
import { trackBeginCheckout, trackAddPaymentInfo } from '@/lib/analytics-events';
import { IL_CITIES } from '@/data/il-cities';
import { BitPayment, type BitSenderDetails } from '@/components/payment/BitPayment';
import { PayPalButton } from '@/components/payment/PayPalButton';
import { CartLine, ArrivalLine } from '@/components/cart/CartParts';
import { CartProgress } from '@/components/cart/CartProgress';
import { CartUpsell } from '@/components/cart/CartUpsell';
import { CheckoutError, checkoutMessage, kindFromReason, needsHuman, type CheckoutErrorKind } from '@/lib/checkout-errors';
import { whatsappUrl } from '@/config/store';
import { TrustPoints } from '@/components/trust/TrustPoints';
import type { CartItem } from '@/types';

// ─── Abandoned-cart session helpers ────────────────────────────────────────
function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  let id = sessionStorage.getItem('cart_session_id');
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem('cart_session_id', id);
  }
  return id;
}

async function saveAbandonedCartData(
  sessionId: string,
  email: string,
  items: CartItem[],
  locale: string,
) {
  try {
    await fetch('/api/abandoned-cart/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        email,
        items: items.map((i) => ({
          jerseyId: i.jerseyId,
          name: i.jersey.nameEn || i.jersey.teamName,
          size: i.size,
          quantity: i.quantity,
          price: i.totalPrice,
          imageUrl: i.jersey.imageUrl,
        })),
        locale,
      }),
    });
  } catch {
    // best-effort — never block the UI
  }
}

async function clearAbandonedCart() {
  const sessionId = typeof window !== 'undefined' ? sessionStorage.getItem('cart_session_id') : null;
  if (!sessionId) return;
  try {
    await fetch('/api/abandoned-cart/save', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
    sessionStorage.removeItem('cart_session_id');
  } catch {
    // best-effort
  }
}

// ─── Checkout Form ──────────────────────────────────────────────────────────

interface CheckoutForm {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  street: string;
  zip: string;
  notes: string;
  /** optional; joined into `street` before anything is sent, so the payload shape is unchanged */
  apartment: string;
  // Billing address fields (kept for the payload shape; always equal to shipping)
  billingCountry: string;
  billingCity: string;
  billingStreet: string;
  billingZip: string;
}

const EMPTY_FORM: CheckoutForm = {
  firstName: '', lastName: '', phone: '', email: '',
  // Israel only: the country is fixed, never asked.
  country: 'Israel', city: '', street: '', zip: '', notes: '', apartment: '',
  billingCountry: '', billingCity: '', billingStreet: '', billingZip: '',
};

interface FieldError {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  country?: string;
  city?: string;
  street?: string;
  zip?: string;
}

function CheckoutSection({ isHe, isRtl, split }: {
  isHe: boolean;
  isRtl: boolean;
  split: CartSummary;
}) {
  const clearCart = useCartStore((s) => s.clearCart);
  const items = useCartStore((s) => s.items);
  const { toast } = useToast();
  const router = useRouter();
  const { locale } = useLocale();
  const { subtotal, shipping: shippingCost, itemCount, freeShipping } = split;

  const [rawForm, setForm] = useState<CheckoutForm>(EMPTY_FORM);
  // What the handlers read: apartment/floor folded into the street line.
  const form = useMemo<CheckoutForm>(
    () => ({ ...rawForm, street: rawForm.apartment.trim() ? `${rawForm.street.trim()}, ${rawForm.apartment.trim()}` : rawForm.street }),
    [rawForm],
  );
  const [method, setMethod] = useState<'bit' | 'paypal' | 'card' | null>(null);
  const [errors, setErrors] = useState<FieldError>({});
  const [submitting, setSubmitting] = useState(false);
  const [showBitFlow, setShowBitFlow] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [payErrKind, setPayErrKind] = useState<CheckoutErrorKind | null>(null);
  const payErrorRef = useRef<HTMLDivElement>(null);
  // One way to show a payment problem: a clear message, then scroll to it.
  const showPayError = useCallback((errOrKind: unknown, fallback: CheckoutErrorKind) => {
    const kind = typeof errOrKind === 'string' ? (errOrKind as CheckoutErrorKind)
      : errOrKind instanceof CheckoutError ? errOrKind.kind : fallback;
    setPayErrKind(kind);
    setPaymentError(checkoutMessage(kind, locale === 'he'));
    requestAnimationFrame(() => payErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }, [locale]);
  const sameAsBilling = true; // billing block removed; billing = shipping

  // Discount code — pre-fill from exit-intent popup if available
  const [discountCode, setDiscountCode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('exit_discount_code') || '';
    }
    return '';
  });
  const [discountApplied, setDiscountApplied] = useState<{ code: string; type: string; value: number; amount: number } | null>(null);
  const [discountError, setDiscountError] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);

  // ── Abandoned cart: re-save whenever items change and email is valid ──────
  useEffect(() => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return;
    const t = setTimeout(() => {
      saveAbandonedCartData(getOrCreateSessionId(), form.email.trim(), items, locale);
    }, 2000);
    return () => clearTimeout(t);
  }, [items, form.email, locale]);

  // Handle return from PayPal redirect flow
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    // Only token is required — PayerID is present for wallet payments but may
    // be absent for guest card payments. We rely on the capture call to
    // determine whether the order was actually approved.
    if (!token) return;
    const raw = sessionStorage.getItem('paypal_pending');
    if (!raw) return;
    window.history.replaceState({}, '', window.location.pathname);
    const pending = JSON.parse(raw) as { payload: Record<string, unknown>; locale: string };
    sessionStorage.removeItem('paypal_pending');
    setSubmitting(true);
    (async () => {
      try {
        const captureRes = await fetch('/api/paypal/capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: token }),
        });
        if (!captureRes.ok) {
          // Capture failed — could be a cancellation or a real error.
          // Check the status to distinguish.
          const errData = await captureRes.json().catch(() => ({}));
          if (errData?.details?.[0]?.issue === 'ORDER_NOT_APPROVED') {
            // Customer backed out of the card form: say so calmly.
            setSubmitting(false);
            toast({ title: pending.locale === 'he' ? 'התשלום בוטל. לא חויבתם, והעגלה מחכה לכם.' : "Payment cancelled. You haven't been charged, and your cart is still here." });
            return;
          }
          throw new CheckoutError('payment_failed');
        }
        const captureData = await captureRes.json();
        // Only save if PayPal confirms COMPLETED status
        if (captureData.status !== 'COMPLETED') {
          // Not yet approved — customer likely cancelled.
          setSubmitting(false);
          return;
        }
        const orderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...pending.payload, paypalOrderId: captureData.orderId }),
        });
        if (!orderRes.ok) {
          // Money was captured: never tell them to pay again.
          throw new CheckoutError(orderRes.status === 409 ? 'busy' : 'paid_not_saved');
        }
        const orderData = await orderRes.json();
        clearCart();
        clearAbandonedCart();
        if (typeof window !== 'undefined') localStorage.removeItem('exit_discount_code');
        router.push(`/${pending.locale}/order-confirmed?orderId=${orderData.orderId}`);
      } catch (err) {
        showPayError(err, 'payment_failed');
        setSubmitting(false);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Discount resolution: ONE discount per order, the bigger of the entered
  // code and the automatic quantity ladder (never both — best-of-one). ──
  const codeDiscount = discountApplied?.amount ?? 0;
  const qtyPercent = quantityDiscountPercent(itemCount);
  const qtyDiscount = quantityDiscountAmount(itemCount, subtotal);
  const useQty = qtyDiscount > 0 && qtyDiscount >= codeDiscount;
  const discountAmount = Math.max(codeDiscount, qtyDiscount);
  // What we send/store: blank code when the automatic volume discount wins.
  const effectiveCode = useQty ? '' : (discountApplied?.code || '');
  // Guard against negative totals (e.g. large discount on free-shipping order)
  // and round to avoid floating-point display artifacts (e.g. 119.99999)
  const finalTotal = Math.max(0, Math.round((subtotal + shippingCost - discountAmount) * 100) / 100);

  // The cart lines the server prices from (it never trusts our totals).
  const pricingLines = useMemo(
    () => items.map((i) => ({ jerseyId: i.jerseyId, quantity: i.quantity, customization: i.customization })),
    [items]
  );

  const applyDiscount = async () => {
    if (!discountCode.trim()) return;
    setDiscountError('');
    setDiscountLoading(true);
    try {
      const res = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountCode.trim(), subtotal, email: form.email.trim() }),
      });
      const data = await res.json();
      if (data.valid) {
        setDiscountApplied({ code: data.code, type: data.type, value: data.value, amount: data.discountAmount });
        setDiscountError('');
      } else {
        setDiscountApplied(null);
        // First-order-only codes need the email to verify it's a first order.
        if (data.reason === 'needs_email') {
          setDiscountError(isHe ? 'הזן את האימייל שלך למעלה כדי להשתמש בקוד זה' : 'Enter your email above to use this code');
          emailInputRef.current?.focus();
          emailInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          setDiscountError(data.error || (isHe ? 'קוד לא תקין' : 'Invalid code'));
        }
      }
    } catch {
      setDiscountError(isHe ? 'שגיאה בבדיקת הקוד' : 'Error validating code');
    } finally {
      setDiscountLoading(false);
    }
  };

  const set = (key: keyof CheckoutForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key as keyof FieldError]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const validate = (): boolean => {
    const e: FieldError = {};
    if (!form.firstName.trim()) e.firstName = isHe ? 'כתבו שם פרטי.' : 'Enter a first name.';
    if (!form.lastName.trim()) e.lastName = isHe ? 'כתבו שם משפחה.' : 'Enter a last name.';
    if (!form.phone.trim()) e.phone = isHe ? 'כתבו מספר טלפון.' : 'Enter a phone number.';
    else if (!/^[\d\-+() ]{7,15}$/.test(form.phone.trim())) e.phone = isHe ? 'מספר הטלפון לא תקין.' : 'That phone number is not valid.';
    if (!form.email.trim()) e.email = isHe ? 'כתבו אימייל.' : 'Enter an email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = isHe ? 'כתובת האימייל לא תקינה.' : 'That email address is not valid.';
    if (!form.city.trim()) e.city = isHe ? 'כתבו עיר.' : 'Enter a city.';
    if (!rawForm.street.trim()) e.street = isHe ? 'כתבו רחוב ומספר.' : 'Enter a street and number.';
    if (!form.zip.trim()) e.zip = isHe ? 'כתבו מיקוד.' : 'Enter a postcode.';
    else if (!/^\d{7}$/.test(form.zip.trim())) e.zip = isHe ? 'מיקוד הוא 7 ספרות.' : 'A postcode is 7 digits.';
    setErrors(e);
    // Move focus to the first field with an error.
    const first = (['firstName', 'lastName', 'phone', 'email', 'city', 'street', 'zip'] as const).find((k) => e[k]);
    if (first) requestAnimationFrame(() => document.getElementById(`co-${first}`)?.focus());
    return Object.keys(e).length === 0;
  };

  const saveOrder = useCallback(
    async (options: {
      paymentIntentId?: string;
      paypalOrderId?: string;
      method: 'bit' | 'paypal' | 'card';
      bitSenderDetails?: BitSenderDetails;
    }) => {
      try {
        const isBit = options.method === 'bit';
        const backendMethod = options.method;
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items,
            shippingInfo: {
              firstName: form.firstName,
              lastName: form.lastName,
              phone: form.phone,
              email: form.email,
              country: form.country,
              city: form.city,
              street: form.street,
              zip: form.zip,
              notes: form.notes,
              billingCountry: sameAsBilling ? form.country : form.billingCountry,
              billingCity: sameAsBilling ? form.city : form.billingCity,
              billingStreet: sameAsBilling ? form.street : form.billingStreet,
              billingZip: sameAsBilling ? form.zip : form.billingZip,
            },
            paymentMethod: backendMethod,
            paymentStatus: isBit ? 'pending' : 'completed',
            paymentIntentId: options.paymentIntentId,
            paypalOrderId: options.paypalOrderId,
            bitSenderDetails: options.bitSenderDetails,
            subtotal,
            shipping: shippingCost,
            discountCode: effectiveCode,
            discountAmount,
            total: finalTotal,
            currency: CURRENCY_CODE,
          }),
        });

        if (!response.ok) {
          throw new CheckoutError(response.status === 409 ? 'busy' : isBit ? 'bit_not_saved' : 'paid_not_saved');
        }

        return await response.json();
      } catch (error) {
        console.error('Error saving order:', error);
        throw error;
      }
    },
    [items, form, subtotal, shippingCost, discountAmount, effectiveCode, finalTotal, sameAsBilling]
  );

  const handleBitConfirm = useCallback(
    async (senderDetails: BitSenderDetails) => {
      setSubmitting(true);
      try {
        const result = await saveOrder({ method: 'bit', bitSenderDetails: senderDetails });
        const orderId = result?.orderId;
        if (!orderId) throw new CheckoutError('bit_not_saved');
        clearCart();
        clearAbandonedCart();
        if (typeof window !== 'undefined') localStorage.removeItem('exit_discount_code');
        router.push(`/${locale}/order-confirmed?orderId=${orderId}`);
      } catch (error) {
        showPayError(error, 'bit_not_saved');
      } finally {
        setSubmitting(false);
      }
    },
    [saveOrder, clearCart, router, locale, showPayError]
  );

  const handleBitClick = useCallback(() => {
    if (!validate()) {
      toast({
        title: isHe ? 'נא למלא את כל השדות' : 'Please fill all required fields',
        variant: 'error',
      });
      return;
    }
    setPaymentError('');
    trackAddPaymentInfo(finalTotal, 'BIT', items);
    setShowBitFlow(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, isHe, finalTotal, items]);

  // Credit / debit card button. Routes the buyer straight to PayPal's hosted
  // card-entry form (guest checkout) via the redirect flow, then captures + saves
  // on return. Saved as a `card` order. (PayPal-account payments use the official
  // PayPal button below, not this redirect.)
  const handleCardClick = useCallback(async () => {
    if (!validate()) {
      toast({
        title: isHe ? 'נא למלא את כל השדות' : 'Please fill all required fields',
        variant: 'error',
      });
      return;
    }
    setSubmitting(true);
    setPaymentError('');
    trackAddPaymentInfo(finalTotal, 'Card', items);
    try {
      const payload = {
        items,
        shippingInfo: {
          firstName: form.firstName, lastName: form.lastName,
          phone: form.phone, email: form.email,
          country: form.country, city: form.city,
          street: form.street, zip: form.zip, notes: form.notes,
          billingCountry: sameAsBilling ? form.country : form.billingCountry,
          billingCity: sameAsBilling ? form.city : form.billingCity,
          billingStreet: sameAsBilling ? form.street : form.billingStreet,
          billingZip: sameAsBilling ? form.zip : form.billingZip,
        },
        paymentMethod: 'card',
        paymentStatus: 'completed',
        subtotal,
        shipping: shippingCost,
        discountCode: effectiveCode,
        discountAmount,
        total: finalTotal,
        currency: CURRENCY_CODE,
      };
      sessionStorage.setItem('paypal_pending', JSON.stringify({ payload, locale }));
      const res = await fetch('/api/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: pricingLines,
          discountCode: effectiveCode,
          amount: finalTotal.toFixed(2),
          preferCard: true,
          returnUrl: `${window.location.origin}/${locale}/cart`,
          cancelUrl: `${window.location.origin}/${locale}/cart`,
          shippingAddress: {
            firstName: form.firstName, lastName: form.lastName,
            street: form.street, city: form.city,
            zip: form.zip, country: form.country,
            phone: form.phone, email: form.email,
          },
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new CheckoutError(res.status === 409 ? kindFromReason(d.reason) : 'start_failed');
      }
      const data = await res.json();
      if (!data.approveUrl) throw new CheckoutError('start_failed');
      window.location.href = data.approveUrl;
    } catch (err) {
      sessionStorage.removeItem('paypal_pending');
      showPayError(err, 'start_failed');
      setSubmitting(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, items, pricingLines, subtotal, shippingCost, discountApplied, discountAmount, effectiveCode, finalTotal, sameAsBilling, locale, isHe]);

  // Official PayPal button success → save as a `paypal` order, then confirm.
  const handlePayPalSuccess = useCallback(async (paypalOrderId: string) => {
    setSubmitting(true);
    try {
      const result = await saveOrder({ method: 'paypal', paypalOrderId });
      const orderId = result?.orderId;
      if (!orderId) throw new CheckoutError('paid_not_saved');
      clearCart();
      clearAbandonedCart();
      if (typeof window !== 'undefined') localStorage.removeItem('exit_discount_code');
      router.push(`/${locale}/order-confirmed?orderId=${orderId}`);
    } catch (error) {
      showPayError(error, 'paid_not_saved');
      setSubmitting(false);
    }
  }, [saveOrder, clearCart, router, locale, showPayError]);


  const field = (err?: string) => `t-body w-full h-12 px-3 bg-bg text-text placeholder:text-text-muted border ${err ? 'border-error' : 'border-border-strong'}`;
  const labelCls = 't-label block text-text mb-1';
  const Err = ({ id, msg }: { id: string; msg?: string }) => (msg ? <p id={id} className="t-meta text-error mt-1">{msg}</p> : null);
  const opt = isHe ? '(לא חובה)' : '(optional)';

  const input = (
    key: keyof CheckoutForm,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
    err?: string,
  ) => (
    <div>
      <label htmlFor={`co-${key}`} className={labelCls}>{label}</label>
      <input
        id={`co-${key}`}
        name={key}
        value={rawForm[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={!!err || undefined}
        aria-describedby={err ? `co-${key}-err` : undefined}
        className={field(err)}
        {...props}
      />
      <Err id={`co-${key}-err`} msg={err} />
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      {/* ── Summary ── */}
      <section aria-labelledby="sum-h" className="flex flex-col gap-2">
        <h2 id="sum-h" className="t-h2 text-text">{isHe ? 'סיכום' : 'Summary'}</h2>
        <dl className="t-body">
          <div className="flex justify-between py-2 border-b border-border">
            <dt className="text-text">{isHe ? <>חולצות (<bdi dir="ltr">{itemCount}</bdi>)</> : <>Shirts (<bdi dir="ltr">{itemCount}</bdi>)</>}</dt>
            <dd><Price value={subtotal} size="t-label" className="text-text" /></dd>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between py-2 border-b border-border">
              <dt className="text-text">
                {useQty
                  ? isHe ? <>הנחת כמות <bdi dir="ltr">{qtyPercent}%</bdi> (<bdi dir="ltr">{itemCount}</bdi> חולצות)</> : <>Quantity discount <bdi dir="ltr">{qtyPercent}%</bdi> (<bdi dir="ltr">{itemCount}</bdi> shirts)</>
                  : <>{isHe ? 'קוד הנחה' : 'Discount code'} <bdi dir="ltr">{discountApplied?.code ?? ''}</bdi></>}
              </dt>
              <dd className="text-text tabular-nums"><bdi dir="ltr">−₪{discountAmount}</bdi></dd>
            </div>
          )}
          <div className="flex justify-between py-2 border-b border-border">
            <dt className="text-text">{isHe ? 'משלוח' : 'Shipping'}</dt>
            <dd className="text-text tabular-nums">
              {freeShipping ? (isHe ? 'חינם' : 'Free') : <bdi dir="ltr">₪{PRICES.shippingFlat}</bdi>}
            </dd>
          </div>
          <div className="flex justify-between items-baseline pt-3">
            <dt className="t-label text-text">{isHe ? 'סה״כ לתשלום' : 'Total to pay'}</dt>
            <dd><Price value={finalTotal} size="t-price-lg" className="text-text" /></dd>
          </div>
        </dl>
        <CartProgress itemCount={itemCount} isHe={isHe} />
        <ArrivalLine locale={isHe ? 'he' : 'en'} />
        <p className="t-meta text-text-muted">
          {isHe ? 'תשלום ב-Bit, ב-PayPal או בכרטיס. מוצר פגום מוחלף בחינם.' : 'Pay with Bit, PayPal or card. A faulty item is replaced free of charge.'}
        </p>
      </section>

      {/* ── Delivery details ── */}
      <section aria-labelledby="del-h" className="flex flex-col gap-4">
        <h2 id="del-h" className="t-h2 text-text">{isHe ? 'פרטי משלוח' : 'Delivery details'}</h2>
        {input('firstName', isHe ? 'שם פרטי' : 'First name', { autoComplete: 'given-name', required: true }, errors.firstName)}
        {input('lastName', isHe ? 'שם משפחה' : 'Last name', { autoComplete: 'family-name', required: true }, errors.lastName)}
        {input('phone', isHe ? 'טלפון' : 'Phone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel', dir: 'ltr', required: true }, errors.phone)}
        <div>
          <label htmlFor="co-email" className={labelCls}>{isHe ? 'אימייל' : 'Email'}</label>
          <input
            id="co-email"
            ref={emailInputRef}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            dir="ltr"
            required
            value={rawForm.email}
            onChange={(e) => set('email', e.target.value)}
            onBlur={() => {
              if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
                saveAbandonedCartData(getOrCreateSessionId(), form.email.trim(), items, locale);
              }
            }}
            aria-invalid={!!errors.email || undefined}
            aria-describedby={errors.email ? 'co-email-err co-email-help' : 'co-email-help'}
            className={field(errors.email)}
          />
          <p id="co-email-help" className="t-meta text-text-muted mt-1">{isHe ? 'לקבלה ולמעקב' : 'For the receipt and tracking'}</p>
          <Err id="co-email-err" msg={errors.email} />
        </div>
        {input('city', isHe ? 'עיר' : 'City', { autoComplete: 'address-level2', list: 'il-cities', required: true }, errors.city)}
        <datalist id="il-cities">{IL_CITIES.map((c) => <option key={c} value={c} />)}</datalist>
        {input('street', isHe ? 'רחוב ומספר' : 'Street and number', { autoComplete: 'address-line1', required: true }, errors.street)}
        {input('apartment', `${isHe ? 'דירה / קומה' : 'Apartment / floor'} ${opt}`, { autoComplete: 'address-line2' })}
        {input('zip', isHe ? 'מיקוד' : 'Postcode', { inputMode: 'numeric', autoComplete: 'postal-code', dir: 'ltr', maxLength: 7, required: true }, errors.zip)}
        <div>
          <label htmlFor="co-notes" className={labelCls}>{isHe ? 'הערות לשליח' : 'Notes for the courier'} {opt}</label>
          <textarea
            id="co-notes"
            name="notes"
            rows={3}
            value={rawForm.notes}
            onChange={(e) => set('notes', e.target.value)}
            className="t-body w-full p-3 bg-bg text-text border border-border-strong"
          />
        </div>
        <p className="t-meta text-text-muted">{isHe ? 'משלוחים לישראל בלבד.' : 'We ship to Israel only.'}</p>
      </section>

      {/* ── Discount code ── */}
      <section aria-labelledby="code-h" className="flex flex-col gap-2">
        <label id="code-h" htmlFor="co-code" className="t-label text-text">{isHe ? 'קוד הנחה' : 'Discount code'} {opt}</label>
        <div className="flex gap-2">
          <input
            id="co-code"
            type="text"
            dir="ltr"
            value={discountCode}
            onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
            disabled={!!discountApplied}
            className="t-body flex-1 min-w-0 h-12 px-3 bg-bg text-text border border-border-strong disabled:bg-surface"
          />
          {discountApplied ? (
            <button
              type="button"
              onClick={() => { setDiscountApplied(null); setDiscountCode(''); }}
              className="t-label h-12 px-4 bg-bg border border-border-strong text-text hover:bg-surface"
            >
              {isHe ? 'הסרה' : 'Remove'}
            </button>
          ) : (
            <Button type="button" variant="secondary" onClick={applyDiscount} loading={discountLoading} disabled={!discountCode.trim()}>
              {isHe ? 'החלה' : 'Apply'}
            </Button>
          )}
        </div>
        {discountError && <p className="t-meta text-error" role="alert">{discountError}</p>}
        {discountApplied && !useQty && (
          <p className="t-meta text-text">{isHe ? <>הקוד <bdi dir="ltr">{discountApplied.code}</bdi> הוחל.</> : <>Code <bdi dir="ltr">{discountApplied.code}</bdi> applied.</>}</p>
        )}
        {discountApplied && useQty && (
          <p className="t-meta text-text">
            {isHe
              ? `הנחת הכמות (${qtyPercent}%) גדולה יותר מהקוד, אז היא זו שהוחלה. הנחה אחת להזמנה.`
              : `Your ${qtyPercent}% quantity discount is bigger than the code, so it applies instead. One discount per order.`}
          </p>
        )}
      </section>

      {/* ── Payment ── */}
      <section aria-labelledby="pay-h" className="flex flex-col gap-4">
        <h2 id="pay-h" className="t-h2 text-text">{isHe ? 'תשלום' : 'Payment'}</h2>
        <TrustPoints locale={isHe ? 'he' : 'en'} compact />

        {paymentError && !showBitFlow && (
          <div ref={payErrorRef} role="alert" className="border border-error bg-bg p-4 flex flex-col gap-3">
            <p className="t-body text-text">{paymentError}</p>
            {payErrKind && needsHuman(payErrKind) ? (
              <a
                href={whatsappUrl(`${isHe ? 'שילמתי אבל ההזמנה לא נשמרה. המייל שלי:' : 'I paid but my order was not saved. My email:'} ${form.email}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="t-label inline-flex items-center justify-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4"
              >
                {isHe ? 'לשלוח לנו הודעה בוואטסאפ' : 'Message us on WhatsApp'}
              </a>
            ) : (
              <p className="t-meta text-text-muted">
                {isHe ? 'הפרטים שמילאתם נשמרו. אפשר ללחוץ שוב על כפתור התשלום למטה.' : 'Your details are still filled in. You can press the payment button below again.'}
              </p>
            )}
          </div>
        )}

        {!showBitFlow ? (
          <>
            <div
              className="grid grid-cols-3 gap-2"
              role="radiogroup"
              aria-labelledby="pay-h"
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
                e.preventDefault();
                const order = ['bit', 'paypal', 'card'] as const;
                const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
                const cur = order.indexOf(method ?? 'bit');
                const next = order[(cur + step + order.length) % order.length];
                setMethod(next);
                (e.currentTarget.querySelector(`[data-method="${next}"]`) as HTMLElement | null)?.focus();
              }}
            >
              {([
                { id: 'bit' as const, body: <Image src="/images/bit-logo.png" alt="" width={40} height={40} />, label: 'Bit' },
                { id: 'paypal' as const, body: <span className="t-meta text-text-muted">{isHe ? 'חשבון PayPal' : 'PayPal account'}</span>, label: 'PayPal' },
                { id: 'card' as const, body: <span className="t-meta text-text-muted">Visa · Mastercard</span>, label: isHe ? 'כרטיס אשראי' : 'Credit card' },
              ]).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  data-method={t.id}
                  aria-checked={method === t.id}
                  tabIndex={method === t.id || (method === null && t.id === 'bit') ? 0 : -1}
                  onClick={() => setMethod(t.id)}
                  disabled={submitting}
                  className={`min-h-[72px] px-2 py-2 flex flex-col items-center justify-center gap-1 border ${method === t.id ? 'border-border-strong bg-surface' : 'border-border bg-bg hover:border-border-strong'}`}
                >
                  <span className="h-10 flex items-center justify-center text-center leading-tight">{t.body}</span>
                  <span className="t-label text-text">{t.label}</span>
                  <span className={`w-4 h-4 rounded-full border ${method === t.id ? 'border-[5px] border-inverse' : 'border-border-strong'}`} aria-hidden="true" />
                </button>
              ))}
            </div>

            {method === 'bit' && (
              <Button size="lg" className="w-full" onClick={handleBitClick} disabled={submitting}>
                {isHe ? <>לתשלום ב-Bit · <bdi dir="ltr">₪{finalTotal}</bdi></> : <>Pay with Bit · <bdi dir="ltr">₪{finalTotal}</bdi></>}
              </Button>
            )}

            {method === 'card' && (
              <div className="border border-border-strong p-4 flex flex-col gap-3">
                <p className="t-body text-text flex items-start gap-2">
                  <Lock className="w-4 h-4 mt-1 shrink-0" aria-hidden="true" />
                  {isHe ? 'תועברו לעמוד תשלום מאובטח ותחזרו לכאן לאישור.' : "You'll go to a secure payment page and come back here to confirm."}
                </p>
                <Button size="lg" className="w-full" onClick={handleCardClick} loading={submitting}>
                  {isHe ? <>לתשלום <bdi dir="ltr">₪{finalTotal}</bdi></> : <>Pay <bdi dir="ltr">₪{finalTotal}</bdi></>}
                </Button>
              </div>
            )}

            {/* Official PayPal button, shown once the PayPal tile is chosen. */}
            {method === 'paypal' && (
            <div className={submitting ? 'opacity-50 pointer-events-none' : ''}>
              <PayPalButton
                amount={finalTotal}
                items={pricingLines}
                discountCode={effectiveCode}
                isHe={isHe}
                shippingAddress={{
                  firstName: form.firstName, lastName: form.lastName,
                  street: form.street, city: form.city,
                  zip: form.zip, country: form.country,
                  phone: form.phone, email: form.email,
                }}
                onValidate={() => {
                  if (!validate()) {
                    toast({ title: isHe ? 'נא למלא את כל השדות' : 'Please fill all required fields', variant: 'error' });
                    return false;
                  }
                  setPaymentError('');
                  return true;
                }}
                onSuccess={handlePayPalSuccess}
                onError={(kind) => { showPayError(kind, 'payment_failed'); setSubmitting(false); }}
              />
            </div>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              onClick={() => { setShowBitFlow(false); setSubmitting(false); setPaymentError(''); }}
              className="t-label self-start h-11 text-text underline underline-offset-4 hover:no-underline"
            >
              {isHe ? 'חזרה לבחירת תשלום' : 'Back to payment options'}
            </button>
            {paymentError && (
              <div className="flex flex-col gap-2" role="alert">
                <p className="t-label text-error">{isHe ? 'התשלום ב-Bit לא הושלם.' : 'The Bit payment was not completed.'}</p>
                <p className="t-meta text-text-muted">{paymentError}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={() => setPaymentError('')}>{isHe ? 'לנסות שוב' : 'Try again'}</Button>
                  <Button variant="secondary" onClick={() => { setShowBitFlow(false); setPaymentError(''); setMethod('card'); }}>
                    {isHe ? 'תשלום בכרטיס במקום' : 'Pay by card instead'}
                  </Button>
                </div>
              </div>
            )}
            <BitPayment
              amount={finalTotal}
              isHe={isHe}
              isRtl={isRtl}
              onConfirm={handleBitConfirm}
              loading={submitting}
              onPayByCard={() => { setShowBitFlow(false); setPaymentError(''); setMethod('card'); }}
            />
          </div>
        )}
      </section>
    </div>
  );
}

// ─── Main Cart Page ─────────────────────────────────────────────────────────

export function CartPageClient() {
  const { locale, isRtl } = useLocale();
  const hydrated = useHydration();
  const isHe = locale === 'he';

  const items = useCartStore((s) => s.items);
  const syncPrices = useCartStore((s) => s.syncPrices);

  // Reconcile stale persisted cart prices against the live catalogue.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    fetch('/api/products')
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        const list = res.data ?? res ?? [];
        const priceMap = new Map<string, number>();
        for (const p of list) {
          if (p?.id != null && typeof p.price === 'number') priceMap.set(p.id, p.price);
        }
        if (priceMap.size > 0) syncPrices(priceMap);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [hydrated, syncPrices]);

  const hasItems = hydrated && items.length > 0;
  const split = useMemo(() => summarizeCart(hydrated ? items : []), [items, hydrated]);

  const beginCheckoutFired = useRef(false);
  useEffect(() => {
    if (hasItems && !beginCheckoutFired.current) {
      beginCheckoutFired.current = true;
      trackBeginCheckout(items, split.subtotal + split.shipping);
    }
  }, [hasItems, items, split.subtotal, split.shipping]);

  const lineKey = (item: CartItem) =>
    `${item.jerseyId}-${item.size}-${item.customization?.customName ?? ''}-${item.customization?.customNumber ?? ''}-${item.customization?.hasPatch ? '1' : '0'}-${item.customization?.hasPants ? '1' : '0'}-${item.customization?.isPlayerVersion ? '1' : '0'}`;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8 pb-16">
      <h1 className="t-h1 text-text">{isHe ? 'סל' : 'Cart'}</h1>

      {!hydrated ? (
        <div className="mt-6 h-64 bg-surface animate-pulse" aria-hidden="true" />
      ) : hasItems ? (
        <div className="mt-6 lg:grid lg:grid-cols-[1fr_440px] lg:gap-12 lg:items-start">
          <div>
            <ul className="border-t border-border">
              {items.map((item) => <CartLine key={lineKey(item)} item={item} />)}
            </ul>
            <Link href={`/${locale}/discover`} className="t-label mt-4 inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
              {isHe ? 'להמשיך לקנות' : 'Keep shopping'}
            </Link>
            <CartUpsell items={items} />
          </div>
          <div className="mt-8 lg:mt-0 lg:sticky lg:top-[calc(var(--header-h)+24px)]">
            <CheckoutSection isHe={isHe} isRtl={isRtl} split={split} />
          </div>
        </div>
      ) : (
        <div className="mt-4 max-w-prose">
          <p className="t-body text-text">{isHe ? 'הסל ריק.' : 'Your cart is empty.'}</p>
          <Link href={`/${locale}/discover`} className="t-label mt-6 inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'לכל החולצות' : 'All shirts'}
          </Link>
        </div>
      )}
    </div>
  );
}
