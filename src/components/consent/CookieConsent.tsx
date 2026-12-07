'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CONSENT_EVENT, consentNeeded, getConsent, setConsent } from '@/lib/consent';

// Small, non-blocking bar at the bottom. Both choices are equal-weight buttons,
// so declining is as easy as accepting.
export function CookieConsent() {
  const pathname = usePathname();
  const isHe = !pathname?.startsWith('/en');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!consentNeeded()) return;
    setOpen(getConsent() === null);
    const onChange = (e: Event) => setOpen((e as CustomEvent).detail === null);
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  if (!open) return null;

  const choose = (v: 'granted' | 'denied') => {
    setConsent(v);
    setOpen(false);
  };

  return (
    <div
      role="region"
      aria-label={isHe ? 'הסכמה לעוגיות' : 'Cookie consent'}
      className="fixed inset-x-0 bottom-[calc(var(--dock-h,0px)+8px)] md:bottom-4 z-50 px-3"
    >
      <div className="max-w-[720px] mx-auto bg-bg border border-border-strong shadow-lg p-4 flex flex-col md:flex-row md:items-center gap-3">
        <p className="t-meta text-text flex-1">
          {isHe
            ? 'אנחנו משתמשים בעוגיות סטטיסטיקה (Google Analytics) רק אם תאשרו, כדי להבין מה עובד באתר. העגלה והמועדפים נשמרים בכל מקרה במכשיר שלכם. '
            : 'We use analytics cookies (Google Analytics) only if you agree, to learn what works on the site. Your cart and favourites are saved on your device either way. '}
          <Link href={`/${isHe ? 'he' : 'en'}/privacy`} className="underline underline-offset-4 hover:no-underline">
            {isHe ? 'מדיניות פרטיות' : 'Privacy policy'}
          </Link>
        </p>
        <div className="flex gap-2 shrink-0">
          <button type="button" onClick={() => choose('denied')} className="t-label h-11 px-4 bg-bg border border-border-strong text-text hover:bg-surface">
            {isHe ? 'לא, תודה' : 'No thanks'}
          </button>
          <button type="button" onClick={() => choose('granted')} className="t-label h-11 px-4 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'מאשר/ת' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  );
}
