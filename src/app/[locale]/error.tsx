'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { RecoveryLinks } from '@/components/errors/RecoveryLinks';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const locale = pathname?.startsWith('/en') ? 'en' : 'he';
  const isHe = locale === 'he';
  const inCheckout = /\/cart(\/|$)/.test(pathname ?? '');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16">
      <div className="max-w-prose">
        <h1 className="t-h1 text-text">{isHe ? 'משהו נשבר אצלנו.' : 'Something broke on our side.'}</h1>
        <p className="t-body text-text mt-3">
          {isHe
            ? 'זה לא אתם. לחצו על "לנסות שוב". אם זה חוזר, כתבו לנו בוואטסאפ ונטפל בזה.'
            : "It's not you. Press \"Try again\". If it keeps happening, message us on WhatsApp and we'll sort it out."}
        </p>
        {inCheckout && (
          <p className="t-body text-text mt-3">
            {isHe
              ? 'העגלה שלכם שמורה במכשיר ולא חויבתם על שום דבר בדף הזה.'
              : 'Your cart is saved on this device, and nothing on this page charged you.'}
          </p>
        )}
        <div className="mt-6">
          <button type="button" onClick={reset} className="t-label h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'לנסות שוב' : 'Try again'}
          </button>
        </div>
        <RecoveryLinks locale={locale} />
        {error.digest && (
          <p className="t-meta text-text-muted mt-6">
            {isHe ? 'קוד תקלה (אם תפנו אלינו):' : 'Error code (if you contact us):'} <bdi dir="ltr">{error.digest}</bdi>
          </p>
        )}
      </div>
    </div>
  );
}
