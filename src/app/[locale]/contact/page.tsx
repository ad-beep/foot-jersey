import type { Metadata } from 'next';
import { localBusinessSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/constants';
import { STORE, whatsappUrl } from '@/config/store';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'צור קשר' : 'Contact',
    description: isHe
      ? 'פנו אלינו בוואטסאפ, באינסטגרם או בטיקטוק.'
      : 'Reach us on WhatsApp, Instagram or TikTok.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/contact`,
      languages: { en: `${SITE_URL}/en/contact`, he: `${SITE_URL}/he/contact` },
    },
  };
}

export default function ContactPage({ params }: { params: { locale: string } }) {
  const isHe = params.locale === 'he';
  const schema = localBusinessSchema();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)' }}>
        {/* Header */}
        <div className="py-20 md:py-28" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className={`max-w-[700px] mx-auto px-4 md:px-6 `}>
            <p className="t-meta text-text-muted mb-4">{isHe ? 'יצירת קשר' : 'Get in Touch'}</p>
            <h1
              className="[font-stretch:75%] font-bold text-text mb-4"
              style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', lineHeight: 1 }}
            >
              {isHe ? 'אנחנו כאן בשבילך.' : "We're here for you."}
            </h1>
            <p className="text-base" style={{ color: 'var(--text-muted)' }}>
              {isHe
                ? 'שאלה על הזמנה, מידה או משלוח? כתבו לנו.'
                : 'A question about an order, a size or shipping? Write to us.'}
            </p>
          </div>
        </div>

        {/* Contact options */}
        <div className="max-w-[700px] mx-auto px-4 md:px-6 py-12">
          <div className="space-y-4">
            {/* WhatsApp — primary */}
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-5 p-6 transition-colors duration-200 border border-[var(--border)] hover:border-border-strong `}
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="w-12 h-12 flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--inverse)', color: 'var(--on-inverse)' }}>
                <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                </svg>
              </div>
              <div className={`flex-1 `}>
                <p className="font-semibold text-text text-sm">WhatsApp</p>
                {STORE.phoneDisplay && (
                  <p className="tabular-nums text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}><bdi dir="ltr">{STORE.phoneDisplay}</bdi></p>
                )}
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {isHe ? 'כתבו לנו, אנחנו עונים בעברית ובאנגלית.' : 'Message us in Hebrew or English.'}
                </p>
              </div>
            </a>

            {/* Instagram */}
            <a
              href="https://www.instagram.com/foot_jersey4"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-5 p-6 transition-colors duration-200 border border-[var(--border)] hover:border-border-strong `}
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="w-12 h-12 flex items-center justify-center shrink-0" style={{ background: 'var(--surface)' }}>
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-text" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <rect width={20} height={20} x={2} y={2} rx={5} />
                  <circle cx={12} cy={12} r={5} />
                  <circle cx={17.5} cy={6.5} r={1.5} fill="currentColor" stroke="none" />
                </svg>
              </div>
              <div className={`flex-1 `}>
                <p className="font-semibold text-text text-sm">Instagram</p>
                <p className="tabular-nums text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>@foot_jersey4</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {isHe ? 'DM לשאלות ועדכונים' : 'DM for questions & updates'}
                </p>
              </div>
            </a>

            {/* TikTok */}
            <a
              href="https://www.tiktok.com/@foot.jerseys4"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-5 p-6 transition-colors duration-200 border border-[var(--border)] hover:border-border-strong `}
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div className="w-12 h-12 flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--surface)' }}>
                <svg viewBox="0 0 24 24" className="w-5 h-5 text-text" fill="currentColor">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.53a8.25 8.25 0 0 0 4.83 1.56V6.64a4.84 4.84 0 0 1-1.07.05Z" />
                </svg>
              </div>
              <div className={`flex-1 `}>
                <p className="font-semibold text-text text-sm">TikTok</p>
                <p className="tabular-nums text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>@foot.jerseys4</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  {isHe ? 'עקוב לעדכונים ודרופים חדשים' : 'Follow for new drops & updates'}
                </p>
              </div>
            </a>
          </div>

          {/* Business info */}
          <div
            className={`mt-10 p-6 `}
            style={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)' }}
          >
            <p className="font-semibold text-text text-sm mb-4">
              {isHe ? 'פרטי העסק' : 'Business Details'}
            </p>
            <div className="space-y-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              <p><span className="text-text">FootJersey</span></p>
              <p>{isHe ? 'ישראל' : 'Israel'}</p>
              <p>{isHe ? 'שפות: עברית, אנגלית' : 'Languages: Hebrew, English'}</p>
              
              <p>{isHe ? 'תשלום: BIT, PayPal וכרטיס אשראי' : 'Payment: BIT, PayPal and card'}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
