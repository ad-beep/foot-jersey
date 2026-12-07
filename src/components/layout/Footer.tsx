'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/hooks/useLocale';
import { STORE, whatsappUrl } from '@/config/store';
import { CATEGORIES } from '@/lib/constants';
import { Lock } from 'lucide-react';
import { consentNeeded, resetConsent } from '@/lib/consent';

type L = { he: string; en: string; href: string };

const linkCls = 't-body inline-flex items-center min-h-[44px] md:min-h-0 md:py-1 text-text underline-offset-4 hover:underline';

function NewsletterField({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), locale }),
      });
      if (!res.ok) throw new Error('failed');
      setStatus('done');
      setEmail('');
    } catch {
      setStatus('error');
    }
  };

  return (
    <form onSubmit={submit} className="max-w-sm" noValidate>
      <label htmlFor="footer-email" className="t-label block text-text mb-2">
        {isHe ? 'עדכונים על חולצות חדשות במייל' : 'New shirts by email'}
      </label>
      <div className="flex">
        <input
          id="footer-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          className="t-body flex-1 min-w-0 h-12 px-3 bg-bg text-text placeholder:text-text-muted border border-border"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          aria-busy={status === 'loading' || undefined}
          className="t-label h-12 px-4 bg-inverse text-on-inverse hover:underline underline-offset-4 disabled:bg-border disabled:text-text-muted"
        >
          {isHe ? 'הרשמה' : 'Sign up'}
        </button>
      </div>
      <p className="t-meta mt-2 min-h-[1.5em]" role="status" aria-live="polite">
        {status === 'done' && <span className="text-text">{isHe ? 'נרשמת. אפשר לבטל מכל מייל.' : "You're on the list. Unsubscribe from any email."}</span>}
        {status === 'error' && <span className="text-error">{isHe ? 'זה לא עבד. בדקו את הכתובת ונסו שוב.' : "That didn't work. Check the address and try again."}</span>}
      </p>
    </form>
  );
}

function CookieSettingsLink({ isHe }: { isHe: boolean }) {
  if (!consentNeeded()) return null;
  return (
    <button type="button" onClick={resetConsent} className="text-start md:text-end underline underline-offset-4 hover:no-underline">
      {isHe ? 'הגדרות עוגיות' : 'Cookie settings'}
    </button>
  );
}

export function Footer() {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const p = (path: string) => `/${locale}${path}`;

  const shop: L[] = [
    { he: 'כל החולצות', en: 'All shirts', href: p('/discover') },
    ...CATEGORIES.map((c) => ({ he: c.labelHe, en: c.labelEn, href: p(`/category/${c.slug}`) })),
    { he: 'רטרו', en: 'Retro', href: p('/category/retro') },
    { he: 'ילדים', en: 'Kids', href: p('/category/kids') },
    { he: 'מונדיאל 2026', en: 'World Cup 2026', href: p('/category/world-cup-2026') },
    { he: 'קופסת הפתעה', en: 'Mystery box', href: p('/mystery-box') },
  ];
  const help: L[] = [
    { he: 'משלוח', en: 'Shipping', href: p('/shipping') },
    { he: 'החלפות והחזרות', en: 'Exchanges and returns', href: p('/refund') },
    { he: 'מדריך מידות', en: 'Size guide', href: p('/size-guide') },
    { he: 'מעקב הזמנה', en: 'Track an order', href: p('/track-order') },
    { he: 'שאלות נפוצות', en: 'FAQ', href: p('/faq') },
    { he: 'צור קשר', en: 'Contact', href: p('/contact') },
  ];
  const small: L[] = [
    { he: 'תקנון', en: 'Terms', href: p('/terms') },
    { he: 'פרטיות', en: 'Privacy', href: p('/privacy') },
    { he: 'הצהרת נגישות', en: 'Accessibility statement', href: p('/accessibility') },
  ];

  const cols: { he: string; en: string; links: L[] }[] = [
    { he: 'חנות', en: 'Shop', links: shop },
    { he: 'עזרה', en: 'Help', links: help },
    { he: 'האותיות הקטנות', en: 'Small print', links: small },
  ];

  return (
    <footer className="bg-bg border-t border-border pb-[calc(var(--dock-h)+16px)] md:pb-0">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8 md:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {cols.map((col) => (
            <nav key={col.en} aria-label={isHe ? col.he : col.en}>
              <h2 className="t-label text-text mb-2">{isHe ? col.he : col.en}</h2>
              <ul>
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={linkCls}>
                      {isHe ? l.he : l.en}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h2 className="t-label text-text mb-2">{isHe ? 'פרטי העסק' : 'Business details'}</h2>
            <ul className="t-body text-text">
              {STORE.legalName && <li className="py-1">{STORE.legalName}</li>}
              {STORE.businessId && STORE.businessIdType && (
                <li className="py-1">
                  {isHe ? STORE.businessIdType.he : STORE.businessIdType.en}{' '}
                  <bdi dir="ltr" className="tabular-nums">{STORE.businessId}</bdi>
                </li>
              )}
              {STORE.phoneDisplay && (
                <li>
                  <a href={`tel:+${STORE.whatsappE164}`} className={linkCls}>
                    <bdi dir="ltr" className="tabular-nums">{STORE.phoneDisplay}</bdi>
                  </a>
                </li>
              )}
              <li>
                <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className={linkCls}>
                  {isHe ? 'וואטסאפ' : 'WhatsApp'}
                </a>
              </li>
              {STORE.email && (
                <li>
                  <a href={`mailto:${STORE.email}`} className={linkCls}>
                    <bdi dir="ltr">{STORE.email}</bdi>
                  </a>
                </li>
              )}
              {STORE.instagram && (
                <li>
                  <a href={STORE.instagram} target="_blank" rel="noopener noreferrer" className={linkCls}>Instagram</a>
                </li>
              )}
              {STORE.tiktok && (
                <li>
                  <a href={STORE.tiktok} target="_blank" rel="noopener noreferrer" className={linkCls}>TikTok</a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-border flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <NewsletterField locale={locale} />
          <div className="t-meta text-text-muted flex flex-col gap-1 md:items-end">
            <p className="inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              {isHe ? 'תשלום מאובטח: Bit, PayPal או כרטיס אשראי (דרך PayPal)' : 'Secure payment: Bit, PayPal or card (via PayPal)'}
            </p>
            <p>{isHe ? 'הפרטים שלכם חסויים ומשמשים רק למשלוח ההזמנה.' : 'Your details are confidential and used only to ship your order.'}</p>
            <CookieSettingsLink isHe={isHe} />
            <p>© 2026 FootJersey</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
