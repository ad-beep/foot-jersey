// Shared PayPal REST helpers for refunds and webhook verification.
// (orders/route.ts and admin/paypal-lookup keep their own token helpers; this
// module is for the newer refund + webhook code paths.)

export const PAYPAL_API_BASE = 'https://api.paypal.com';

export async function getPayPalAccessToken(): Promise<string> {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('PayPal credentials not configured');
  const res = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const data = await res.json();
  return data.access_token as string;
}

export interface RefundResult {
  ok: boolean;
  refundId?: string;
  status?: string;
  amount?: number;
  error?: string;
}

/**
 * Refund a captured PayPal payment, fully (no amount) or partially (amount in ILS).
 * The idempotency key makes a retried click return the same refund instead of a second one.
 */
export async function refundCapture(
  captureId: string,
  opts: { amount?: number; currency?: string; note?: string; idempotencyKey: string },
): Promise<RefundResult> {
  const token = await getPayPalAccessToken();
  const body: Record<string, unknown> = {};
  if (opts.amount && opts.amount > 0) {
    body.amount = { value: opts.amount.toFixed(2), currency_code: opts.currency || 'ILS' };
  }
  if (opts.note) body.note_to_payer = opts.note.slice(0, 255);
  const res = await fetch(`${PAYPAL_API_BASE}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'PayPal-Request-Id': opts.idempotencyKey,
      Prefer: 'return=representation',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data?.details?.[0]?.issue || data?.name || `HTTP ${res.status}`;
    return { ok: false, error: String(detail) };
  }
  return {
    ok: true,
    refundId: data.id,
    status: data.status,
    amount: data.amount?.value ? parseFloat(data.amount.value) : undefined,
  };
}

/**
 * Ask PayPal whether a webhook delivery is genuine. Needs PAYPAL_WEBHOOK_ID
 * (the id PayPal shows when the webhook URL is registered in the developer dashboard).
 */
export async function verifyWebhookSignature(
  headers: Headers,
  event: unknown,
): Promise<boolean> {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID?.trim();
  if (!webhookId) return false;
  const h = (k: string) => headers.get(k) || '';
  if (!h('paypal-transmission-id') || !h('paypal-transmission-sig')) return false;
  const token = await getPayPalAccessToken();
  const res = await fetch(`${PAYPAL_API_BASE}/v1/notifications/verify-webhook-signature`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_algo: h('paypal-auth-algo'),
      cert_url: h('paypal-cert-url'),
      transmission_id: h('paypal-transmission-id'),
      transmission_sig: h('paypal-transmission-sig'),
      transmission_time: h('paypal-transmission-time'),
      webhook_id: webhookId,
      webhook_event: event,
    }),
  });
  if (!res.ok) return false;
  const data = await res.json().catch(() => ({}));
  return data?.verification_status === 'SUCCESS';
}
