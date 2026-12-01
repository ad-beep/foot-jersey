'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useHydration } from '@/hooks/useHydration';

const DISCOUNT_CODE = 'STAY10'; // TODO(owner): confirm STAY10 is live
const SESSION_KEY = 'exit_popup_shown';
const STORAGE_KEY = 'exit_discount_code';
const DISMISSED_KEY = 'fj_popup_dismissed_at';
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
const EXCLUDED = /\/(cart|checkout|order-confirmed|auth|forgot-password)(\/|$)/;

const safeGet = (s: Storage, k: string) => { try { return s.getItem(k); } catch { return null; } };
const safeSet = (s: Storage, k: string, v: string) => { try { s.setItem(k, v); } catch { /* storage blocked */ } };

/**
 * Desktop-only, non-modal offer card at the bottom-end corner. Never on mobile,
 * never for signed-in users, never within 30 days of a dismissal, never in the
 * purchase flow. Page scroll is never locked.
 */
export function ExitIntentPopup() {
  const params = useParams();
  const pathname = usePathname();
  const locale = (params?.locale as string) || 'en';
  const isHe = locale === 'he';
  const hydrated = useHydration();
  const user = useAuthStore((s) => s.user);

  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const dismiss = useCallback(() => {
    setVisible(false);
    safeSet(localStorage, DISMISSED_KEY, String(Date.now()));
  }, []);

  useEffect(() => {
    if (!hydrated || user) return;
    if (!window.matchMedia('(hover: hover) and (min-width: 768px)').matches) return;
    if (EXCLUDED.test(pathname || '')) return;
    if (safeGet(sessionStorage, SESSION_KEY) || safeGet(localStorage, STORAGE_KEY)) return;
    const dismissedAt = Number(safeGet(localStorage, DISMISSED_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < THIRTY_DAYS) return;

    const mountTime = Date.now();
    const ready = () => Date.now() - mountTime > 8000;
    let fired = false;
    const fire = () => {
      if (fired || !ready()) return;
      fired = true;
      cleanup();
      safeSet(sessionStorage, SESSION_KEY, '1');
      setVisible(true);
    };
    const onScroll = () => { if (window.scrollY > window.innerHeight * 1.5) fire(); };
    const onPageLeave = (e: MouseEvent) => { if (e.clientY < 10) fire(); };
    function cleanup() {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseleave', onPageLeave);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onPageLeave);
    return cleanup;
  }, [hydrated, user, pathname]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, dismiss]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    setLoading(true);
    try {
      await fetch('/api/exit-intent/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {
      // best-effort
    } finally {
      setLoading(false);
    }
    safeSet(localStorage, STORAGE_KEY, DISCOUNT_CODE);
    setSubmitted(true);
  };

  if (!visible) return null;

  return (
    <aside
      role="complementary"
      aria-label={isHe ? 'הנחה להזמנה ראשונה' : 'First-order discount'}
      dir={isHe ? 'rtl' : 'ltr'}
      className="fixed bottom-6 end-6 z-[80] w-[360px] bg-bg border border-border-strong p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="t-label text-text pt-2">{isHe ? '10% הנחה על ההזמנה הראשונה' : '10% off your first order'}</h2>
        <button
          type="button"
          onClick={dismiss}
          className="shrink-0 w-11 h-11 -me-2 -mt-1 flex items-center justify-center text-text hover:bg-surface"
          aria-label={isHe ? 'סגירה' : 'Close'}
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {submitted ? (
        <div className="mt-2 flex flex-col gap-2" role="status">
          <p className="t-body text-text">
            {isHe ? 'הקוד שלך:' : 'Your code:'} <bdi dir="ltr" className="t-label">{DISCOUNT_CODE}</bdi>
          </p>
          <p className="t-meta text-text-muted">
            {isHe ? 'הוא יופיע אוטומטית בקופה. פעם אחת, להזמנה הראשונה.' : 'It fills in at checkout. Once, on your first order.'}
          </p>
        </div>
      ) : (
        <>
          <p className="t-meta text-text-muted mt-1">
            {isHe
              ? '10% הנחה על ההזמנה הראשונה. לא מצטבר עם הנחת כמות; תקבלו את הגבוהה מביניהן.'
              : '10% off your first order. Not combined with the quantity discount; you get whichever is higher.'}
          </p>
          <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
            <label htmlFor="exit-email" className="sr-only">{isHe ? 'אימייל' : 'Email'}</label>
            <input
              id="exit-email"
              type="email"
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              className="t-body flex-1 min-w-0 h-12 px-3 bg-bg text-text placeholder:text-text-muted border border-border-strong"
            />
            <button
              type="submit"
              disabled={loading || !email}
              aria-busy={loading || undefined}
              className="t-label h-12 px-4 bg-inverse text-on-inverse hover:underline underline-offset-4 disabled:bg-border disabled:text-text-muted"
            >
              {isHe ? 'לקבלת הקוד' : 'Get the code'}
            </button>
          </form>
        </>
      )}
    </aside>
  );
}
