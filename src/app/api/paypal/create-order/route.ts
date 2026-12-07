import { NextRequest, NextResponse } from 'next/server';
import { fetchJerseys } from '@/lib/google-sheets';
import { SITE_URL } from '@/lib/constants';
import { lookupDiscountCode } from '@/lib/discount-codes';
import { priceCart, PRICE_TOLERANCE, type CodeDiscount } from '@/lib/order-pricing';

export const runtime = 'nodejs';

const PAYPAL_API_BASE = 'https://api.paypal.com';

async function getPayPalAccessToken() {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('PayPal credentials are not configured');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const response = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  if (!response.ok) {
    throw new Error('Failed to get PayPal access token');
  }

  const data = await response.json();
  return data.access_token;
}

// Map common country names → ISO 3166-1 alpha-2 codes for PayPal
const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  israel: 'IL', 'ישראל': 'IL',
  'united states': 'US', usa: 'US',
  'united kingdom': 'GB', uk: 'GB', england: 'GB',
  germany: 'DE', 'גרמניה': 'DE',
  france: 'FR', 'צרפת': 'FR',
  spain: 'ES', 'ספרד': 'ES',
  italy: 'IT', 'איטליה': 'IT',
  netherlands: 'NL', 'הולנד': 'NL',
  canada: 'CA', 'קנדה': 'CA',
  australia: 'AU', 'אוסטרליה': 'AU',
  brazil: 'BR', 'ברזיל': 'BR',
  argentina: 'AR', 'ארגנטינה': 'AR',
};

function resolveCountryCode(countryInput: string | undefined): string {
  if (!countryInput) return 'IL';
  const cleaned = countryInput.trim();
  if (/^[A-Z]{2}$/.test(cleaned)) return cleaned; // already a 2-letter code
  return COUNTRY_NAME_TO_CODE[cleaned.toLowerCase()] ?? 'IL';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items, discountCode, amount, returnUrl, cancelUrl, shippingAddress, preferCard } = body;

    // The charge is computed here from the catalogue — never taken from the
    // browser. `amount` is only the total the shopper saw, used to detect a
    // stale cart so we never charge something different from what was shown.
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json({ error: 'Cart is empty or invalid' }, { status: 400 });
    }

    let code: CodeDiscount | null = null;
    if (typeof discountCode === 'string' && discountCode.trim()) {
      code = await lookupDiscountCode(discountCode);
      if (!code) {
        return NextResponse.json(
          { error: 'Discount code is no longer valid. Please remove it and try again.', reason: 'invalid_code' },
          { status: 409 }
        );
      }
    }

    const catalog = await fetchJerseys();
    const priced = priceCart(items, catalog, code);
    if (priced.unknownIds.length > 0) {
      return NextResponse.json(
        { error: 'Some items in your cart are no longer available. Please refresh your cart.', reason: 'unknown_items' },
        { status: 409 }
      );
    }

    const shownAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (typeof shownAmount === 'number' && Number.isFinite(shownAmount) &&
        Math.abs(shownAmount - priced.total) > PRICE_TOLERANCE) {
      console.warn(`[create-order] Cart total changed: shown ${shownAmount}, server ${priced.total}`);
      return NextResponse.json(
        { error: 'Prices in your cart have changed. Please refresh the page and try again.', reason: 'price_changed', total: priced.total },
        { status: 409 }
      );
    }

    if (priced.total <= 0 || priced.total > 50000) {
      return NextResponse.json({ error: 'Invalid order total' }, { status: 400 });
    }
    const parsedAmount = priced.total;

    const accessToken = await getPayPalAccessToken();

    const purchaseUnit = {
      amount: {
        currency_code: 'ILS',
        value: parsedAmount.toFixed(2),
      },
      ...(shippingAddress && {
        shipping: {
          type: 'SHIPPING',
          name: {
            full_name: `${shippingAddress.firstName} ${shippingAddress.lastName}`.trim(),
          },
          address: {
            address_line_1: shippingAddress.street || '',
            admin_area_2: shippingAddress.city || '',
            postal_code: shippingAddress.zip || '',
            country_code: resolveCountryCode(shippingAddress.country),
          },
        },
      }),
    };

    const finalReturnUrl = returnUrl || `${SITE_URL}/he/cart?payment=success`;
    const finalCancelUrl = cancelUrl || `${SITE_URL}/he/cart?payment=cancelled`;
    const shippingPreference = shippingAddress ? 'SET_PROVIDED_ADDRESS' : 'NO_SHIPPING';

    // `preferCard` lands the buyer directly on PayPal's hosted card-entry form
    // (guest checkout) instead of the PayPal login wall. This is the supported
    // way to accept cards for this IL merchant account. It uses
    // payment_source.paypal.experience_context, which must NOT be combined with
    // application_context — so the two flows are built separately.
    const orderRequestBody = preferCard
      ? {
          intent: 'CAPTURE',
          purchase_units: [purchaseUnit],
          payment_source: {
            paypal: {
              experience_context: {
                landing_page: 'GUEST_CHECKOUT',
                user_action: 'PAY_NOW',
                shipping_preference: shippingPreference,
                return_url: finalReturnUrl,
                cancel_url: finalCancelUrl,
              },
            },
          },
        }
      : {
          intent: 'CAPTURE',
          purchase_units: [purchaseUnit],
          application_context: {
            return_url: finalReturnUrl,
            cancel_url: finalCancelUrl,
            shipping_preference: shippingPreference,
            user_action: 'PAY_NOW',
          },
        };

    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderRequestBody),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('PayPal error:', error);
      return NextResponse.json(
        { error: 'Failed to create PayPal order' },
        { status: response.status }
      );
    }

    const order = await response.json();
    // Normal (application_context) orders expose the approval link as rel
    // 'approve'. Card-first (experience_context / GUEST_CHECKOUT) orders expose
    // it as rel 'payer-action'. Accept either so both flows get a redirect URL.
    const approveUrl =
      order.links?.find(
        (l: { rel: string; href: string }) => l.rel === 'approve' || l.rel === 'payer-action'
      )?.href ?? null;

    return NextResponse.json({
      orderId: order.id,
      status: order.status,
      approveUrl,
    });
  } catch (error) {
    console.error('Error creating PayPal order:', error);
    return NextResponse.json(
      { error: 'Failed to create PayPal order' },
      { status: 500 }
    );
  }
}
