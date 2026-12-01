'use client';

import { usePathname } from 'next/navigation';
import { whatsappUrl } from '@/config/store';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  const isHe = pathname?.startsWith('/he');

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16">
      <div className="max-w-prose">
        <h1 className="t-h1 text-text">{isHe ? 'משהו נשבר אצלנו.' : 'Something broke on our side.'}</h1>
        <p className="t-body text-text mt-3">
          {isHe
            ? 'זה לא אתם. נסו שוב, ואם זה חוזר, כתבו לנו בוואטסאפ.'
            : "It's not you. Try again, and if it keeps happening, message us on WhatsApp."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={reset} className="t-label h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'לנסות שוב' : 'Try again'}
          </button>
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="t-label inline-flex items-center h-12 px-6 bg-bg border border-border-strong text-text hover:bg-surface"
          >
            {isHe ? 'וואטסאפ' : 'WhatsApp'}
          </a>
        </div>
      </div>
    </div>
  );
}
