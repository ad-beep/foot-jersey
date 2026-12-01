import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/constants';
import { SizeTable } from '@/components/product/SizeGuideDialog';
import { FIT_NOTES } from '@/data/size-guide';
import { whatsappUrl } from '@/config/store';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'מדריך מידות' : 'Size guide',
    description: isHe
      ? 'טבלאות מידות למבוגרים ולילדים, בס"מ, והבדלי גזרה בין גרסת אוהד לגרסת שחקן.'
      : 'Adult and kids size tables in cm, and how fan and player versions fit.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/size-guide`,
      languages: { en: `${SITE_URL}/en/size-guide`, he: `${SITE_URL}/he/size-guide` },
    },
  };
}

export default function SizeGuidePage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'he' ? 'he' : 'en';
  const isHe = locale === 'he';

  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-8">
      <div>
        <h1 className="t-h1 text-text">{isHe ? 'מדריך מידות' : 'Size guide'}</h1>
        <p className="t-body text-text-muted mt-2">{FIT_NOTES.fan[locale]}</p>
      </div>

      <section aria-labelledby="adult">
        <h2 id="adult" className="t-h2 text-text mb-4">{isHe ? 'מבוגרים' : 'Adults'}</h2>
        <SizeTable kids={false} locale={locale} />
        <p className="t-body text-text mt-4">{FIT_NOTES.player[locale]}</p>
      </section>

      <section aria-labelledby="kids">
        <h2 id="kids" className="t-h2 text-text mb-4">{isHe ? 'ילדים' : 'Kids'}</h2>
        <SizeTable kids locale={locale} />
        <p className="t-body text-text mt-4">{FIT_NOTES.kids[locale]}</p>
      </section>

      <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="t-label self-start inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
        {isHe ? 'לא בטוחים? שאלו בוואטסאפ' : 'Not sure? Ask on WhatsApp'}
      </a>
    </div>
  );
}
