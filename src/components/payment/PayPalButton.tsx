'use client';

import { useCallback, useRef } from 'react';
import { kindFromReason, type CheckoutErrorKind } from '@/lib/checkout-errors';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { trackAddPaymentInfo } from '@/lib/analytics-events';

interface ShippingAddress {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  phone: string;
  email: string;
}

/** What the server needs to price the cart itself (it never trusts `amount`). */
export interface PayPalCartLine {
  jerseyId: string;
  quantity: number;
  customization: unknown;
}

export interface PayPalButtonProps {
  /** The total the shopper sees; the server rejects the order if its own total differs. */
  amount: number;
  items: PayPalCartLine[];
  discountCode?: string;
  isHe: boolean;
  shippingAddress?: ShippingAddress;
  /** Run form validation before opening PayPal. Return false to abort. */
  onValidate?: () => boolean;
  onSuccess: (orderId: string) => void;
  /** A checkout error kind (see lib/checkout-errors); the cart shows the message. */
  onError: (kind: CheckoutErrorKind) => void;
}

// Sentinel thrown from createOrder when the cart form is invalid. We swallow it
// in onError so the customer sees the field/toast errors, not a scary message.
const VALIDATION_ABORT = 'validation_abort';

/**
 * The PayPal SDK button (branded, recognizable). Renders ONLY the PayPal
 * funding source — card + paylater are disabled so the SDK never loads PayPal's
 * Advanced Card form (ACDC), which isn't available for this IL account. Cards
 * are handled separately by the dedicated card button (hosted guest checkout).
 */
export function PayPalButton({
  amount,
  items,
  discountCode,
  isHe,
  shippingAddress,
  onValidate,
  onSuccess,
  onError,
}: PayPalButtonProps) {
  const isCapturing = useRef(false);
  // Server-provided reason the order couldn't be created (e.g. prices changed),
  // shown instead of the generic failure message.
  const createError = useRef<CheckoutErrorKind | null>(null);

  const handleCreateOrder = useCallback(async () => {
    if (onValidate && !onValidate()) {
      throw new Error(VALIDATION_ABORT);
    }
    trackAddPaymentInfo(amount, 'PayPal');
    const res = await fetch('/api/paypal/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, discountCode, amount: amount.toFixed(2), shippingAddress }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      createError.current = res.status === 409 ? kindFromReason(d.reason) : 'start_failed';
      throw new Error('create_failed');
    }
    createError.current = null;
    return (await res.json()).orderId;
  }, [amount, items, discountCode, shippingAddress, onValidate]);

  const handleApprove = useCallback(
    async (data: { orderID: string }) => {
      if (isCapturing.current) return;
      isCapturing.current = true;
      try {
        const res = await fetch('/api/paypal/capture-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: data.orderID }),
        });
        if (!res.ok) throw new Error('capture_failed');
        const d = await res.json();
        if (d.status !== 'COMPLETED') throw new Error('not_completed');
        onSuccess(d.orderId);
      } catch {
        isCapturing.current = false;
        onError('payment_failed');
      }
    },
    [onSuccess, onError]
  );

  const handleErr = useCallback(
    (err: Record<string, unknown>) => {
      if ((err?.message as string) === VALIDATION_ABORT) return; // expected abort
      if (createError.current) {
        onError(createError.current);
        createError.current = null;
        return;
      }
      onError('payment_failed');
    },
    [onError]
  );

  return (
    <PayPalScriptProvider
      options={{
        clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || '',
        currency: 'ILS',
        intent: 'capture',
        'disable-funding': 'card,paylater',
      }}
    >
      <PayPalButtons
        fundingSource="paypal"
        style={{ layout: 'vertical', color: 'black', shape: 'rect', height: 48, tagline: false, label: 'paypal' }}
        createOrder={handleCreateOrder}
        onApprove={handleApprove}
        onError={handleErr}
      />
    </PayPalScriptProvider>
  );
}
