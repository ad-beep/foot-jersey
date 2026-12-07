// Cookie consent for non-essential tracking (Google Analytics).
//
// The shop itself only uses first-party storage it needs to work (cart,
// favourites, language). Analytics cookies are optional, so they load only
// after the visitor says yes. The banner shows only when analytics is
// actually configured: asking about cookies we don't set would be noise.
import { GA_MEASUREMENT_ID } from './gtag';

export type Consent = 'granted' | 'denied';
const KEY = 'fj-consent';
export const CONSENT_EVENT = 'fj-consent-change';

export const consentNeeded = () => Boolean(GA_MEASUREMENT_ID);

export function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'granted' || v === 'denied' ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: Consent) {
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: v }));
}

/** Re-open the banner (footer "Cookie settings" link). */
export function resetConsent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: null }));
}
