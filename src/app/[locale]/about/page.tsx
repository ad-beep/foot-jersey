import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { localBusinessSchema } from '@/lib/schema';
import { SITE_URL, PRICES, SHIPPING_POLICY } from '@/lib/constants';
import { STORE, whatsappUrl } from '@/config/store';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'איך זה עובד' : 'How it works',
    description: isHe
      ? 'מה אנחנו מוכרים, איך חולצה מגיעה אליכם, ופרטי העסק.'
      : 'What we sell, how a shirt gets to you, and our business details.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/about`,
      languages: { en: `${SITE_URL}/en/about`, he: `${SITE_URL}/he/about` },
    },
  };
}

// About shows a real person only when STORE.about has one; otherwise it is plain facts.
export default function AboutPage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'he' ? 'he' : 'en';
  const isHe = locale === 'he';
  const { min, max } = SHIPPING_POLICY.deliveryTime;
  const about = STORE.about;
  const aboutText = isHe ? about.he : about.en;

  const steps = isHe
    ? [
        'בוחרים חולצה ומידה. אפשר להוסיף שם ומספר.',
        'משלמים ב-Bit או בכרטיס אשראי.',
        'החולצה מיוצרת ומודפסת אחרי ההזמנה.',
        `היא נשלחת אליכם ומגיעה תוך ${min}–${max} שבועות. מקבלים מספר מעקב במייל.`,
      ]
    : [
        'Pick a shirt and a size. Add a name and number if you want.',
        'Pay with Bit or a credit card.',
        'The shirt is made and printed after you order.',
        `It's shipped to you and arrives in ${min}–${max} weeks. You get a tracking number by email.`,
      ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema()) }} />
      <div className="max-w-[800px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-8">
        <h1 className="t-h1 text-text">{isHe ? 'איך זה עובד' : 'How it works'}</h1>

        {about.ownerName && (about.ownerPhotoUrl || aboutText) && (
          <section className="flex flex-col md:flex-row gap-4">
            {about.ownerPhotoUrl && (
              <div className="relative w-40 aspect-[4/5] bg-surface shrink-0">
                <Image src={about.ownerPhotoUrl} alt={about.ownerName} fill sizes="160px" className="object-cover" />
              </div>
            )}
            <div>
              <p className="t-label text-text">{about.ownerName}</p>
              {aboutText && <p className="t-body text-text mt-2">{aboutText}</p>}
            </div>
          </section>
        )}

        <section aria-labelledby="ab-what">
          <h2 id="ab-what" className="t-h2 text-text mb-2">{isHe ? 'מה אנחנו מוכרים' : 'What we sell'}</h2>
          <p className="t-body text-text">
            {isHe
              ? <>רפליקות של חולצות כדורגל בגרסת אוהד, של מועדונים ונבחרות. הן לא מוצר רשמי של המועדונים. חולצה עולה מ-<bdi dir="ltr">₪{PRICES.regular}</bdi>, ושם ומספר על הגב עוד <bdi dir="ltr">₪{PRICES.customization.nameAndNumber}</bdi>.</>
              : <>Fan-version replica football shirts of clubs and national teams. They are not official club merchandise. A shirt costs from <bdi dir="ltr">₪{PRICES.regular}</bdi>, and a name and number on the back is <bdi dir="ltr">₪{PRICES.customization.nameAndNumber}</bdi> more.</>}
          </p>
        </section>

        <section aria-labelledby="ab-how">
          <h2 id="ab-how" className="t-h2 text-text mb-2">{isHe ? 'מהזמנה עד הדלת' : 'From order to door'}</h2>
          <ol className="t-body text-text list-decimal ps-5 flex flex-col gap-1">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </section>

        <section aria-labelledby="ab-biz">
          <h2 id="ab-biz" className="t-h2 text-text mb-2">{isHe ? 'פרטי העסק' : 'Business details'}</h2>
          <ul className="t-body text-text">
            <li className="py-1">FootJersey</li>
            {STORE.legalName && <li className="py-1">{STORE.legalName}</li>}
            {STORE.businessId && STORE.businessIdType && (
              <li className="py-1">{isHe ? STORE.businessIdType.he : STORE.businessIdType.en} <bdi dir="ltr">{STORE.businessId}</bdi></li>
            )}
            <li>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] underline underline-offset-4 hover:no-underline">
                {isHe ? 'וואטסאפ' : 'WhatsApp'}
              </a>
            </li>
            {STORE.phoneDisplay && (
              <li>
                <a href={`tel:+${STORE.whatsappE164}`} className="inline-flex items-center min-h-[44px] underline underline-offset-4 hover:no-underline">
                  <bdi dir="ltr">{STORE.phoneDisplay}</bdi>
                </a>
              </li>
            )}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href={`/${locale}/discover`} className="t-label inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4">
            {isHe ? 'לכל החולצות' : 'All shirts'}
          </Link>
          <Link href={`/${locale}/contact`} className="t-label inline-flex items-center h-12 px-6 bg-bg border border-border-strong text-text hover:bg-surface">
            {isHe ? 'צור קשר' : 'Contact'}
          </Link>
        </div>
      </div>
    </>
  );
}
