'use client';

import { usePathname } from 'next/navigation';
import { RecoveryLinks } from '@/components/errors/RecoveryLinks';

export default function NotFound() {
  const pathname = usePathname();
  const locale = pathname?.startsWith('/en') ? 'en' : 'he';
  const isHe = locale === 'he';

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16">
      <div className="max-w-prose">
        <h1 className="t-h1 text-text">{isHe ? 'אין כאן כלום.' : 'Nothing here.'}</h1>
        <p className="t-body text-text mt-3">
          {isHe ? 'הקישור שבור או שהחולצה ירדה מהאתר. נסו לחפש:' : 'The link is broken or the shirt was taken down. Try a search:'}
        </p>
        <form action={`/${locale}/discover`} method="get" role="search" className="mt-4 flex gap-2">
          <label htmlFor="nf-q" className="sr-only">{isHe ? 'חיפוש חולצות' : 'Search shirts'}</label>
          <input
            id="nf-q"
            name="q"
            type="search"
            placeholder={isHe ? 'קבוצה, נבחרת או עונה' : 'Team, nation or season'}
            className="t-body flex-1 min-w-0 h-12 px-3 bg-surface text-text placeholder:text-text-muted border border-transparent focus-visible:border-border-strong"
          />
          <button type="submit" className="t-label h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'חיפוש' : 'Search'}
          </button>
        </form>
        <RecoveryLinks locale={locale} />
      </div>
    </div>
  );
}
