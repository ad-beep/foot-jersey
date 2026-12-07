// Every message a shopper can see when paying goes wrong, in both languages.
// Each one answers the two questions people actually have: "was I charged?"
// and "what do I do now?".
type Bi = { he: string; en: string };

export type CheckoutErrorKind =
  | 'start_failed' // couldn't open PayPal / card form; nothing charged
  | 'invalid_code' // discount code no longer valid
  | 'unknown_items' // an item left the catalogue
  | 'price_changed' // shown total no longer matches
  | 'payment_failed' // PayPal declined / capture failed; nothing charged
  | 'paid_not_saved' // money taken, order not saved: do NOT pay again
  | 'bit_not_saved' // Bit details not saved
  | 'busy'; // duplicate submit while one is in flight

const MESSAGES: Record<CheckoutErrorKind, Bi> = {
  start_failed: {
    he: 'לא הצלחנו לפתוח את חלון התשלום. לא חויבתם. נסו שוב בעוד רגע, או בחרו אמצעי תשלום אחר.',
    en: "We couldn't open the payment window. You haven't been charged. Try again in a moment, or choose another payment method.",
  },
  invalid_code: {
    he: 'קוד ההנחה כבר לא בתוקף. הסירו אותו ונסו לשלם שוב. לא חויבתם.',
    en: "That discount code isn't valid anymore. Remove it and try paying again. You haven't been charged.",
  },
  unknown_items: {
    he: 'אחת החולצות בעגלה ירדה מהאתר. הסירו אותה ונסו שוב. לא חויבתם.',
    en: "One of the shirts in your cart is no longer available. Remove it and try again. You haven't been charged.",
  },
  price_changed: {
    he: 'המחיר בעגלה התעדכן. רעננו את הדף, בדקו את הסכום ונסו שוב. לא חויבתם.',
    en: "The price in your cart has changed. Refresh the page, check the total and try again. You haven't been charged.",
  },
  payment_failed: {
    he: 'התשלום לא עבר, ולכן לא חויבתם. נסו שוב, או בחרו אמצעי תשלום אחר.',
    en: "The payment didn't go through, so you haven't been charged. Try again, or choose another payment method.",
  },
  paid_not_saved: {
    he: 'התשלום עבר, אבל לא הצלחנו לשמור את ההזמנה. אל תשלמו שוב. שלחו לנו הודעה בוואטסאפ עם המייל שלכם ונאשר את ההזמנה ידנית. גם אנחנו קיבלנו התראה.',
    en: "Your payment went through, but we couldn't save the order. Please don't pay again. Message us on WhatsApp with your email and we'll confirm the order by hand. We've been alerted too.",
  },
  bit_not_saved: {
    he: 'לא הצלחנו לשמור את פרטי ההעברה. נסו שוב, או שלחו לנו צילום של אישור ההעברה בוואטסאפ.',
    en: "We couldn't save your transfer details. Try again, or send us a screenshot of the transfer confirmation on WhatsApp.",
  },
  busy: {
    he: 'ההזמנה כבר בטיפול. חכו כמה שניות ואל תלחצו שוב.',
    en: "Your order is already being processed. Wait a few seconds and don't press again.",
  },
};

export class CheckoutError extends Error {
  constructor(public kind: CheckoutErrorKind) {
    super(kind);
  }
}

export function checkoutMessage(kind: CheckoutErrorKind, isHe: boolean): string {
  return MESSAGES[kind][isHe ? 'he' : 'en'];
}

/** Map a create-order 409 `reason` to a message kind. */
export function kindFromReason(reason: unknown): CheckoutErrorKind {
  return reason === 'invalid_code' || reason === 'unknown_items' || reason === 'price_changed' ? reason : 'start_failed';
}

/** Whether the shopper should be offered WhatsApp instead of a retry. */
export const needsHuman = (kind: CheckoutErrorKind) => kind === 'paid_not_saved';
