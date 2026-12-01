import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL } from '@/lib/constants';
import { STORE, whatsappUrl } from '@/config/store';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'הצהרת נגישות' : 'Accessibility statement',
    description: isHe ? 'מה עשינו כדי שהאתר יהיה נגיש, מה עוד לא, ואיך לפנות אלינו.' : 'What we did to make the site accessible, what is not there yet, and how to reach us.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/accessibility`,
      languages: { en: `${SITE_URL}/en/accessibility`, he: `${SITE_URL}/he/accessibility` },
    },
  };
}

// TODO(owner): confirm the target standard after an accessibility audit, and add the coordinator.
export default function AccessibilityPage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'he' ? 'he' : 'en';
  const isHe = locale === 'he';
  const a = STORE.accessibility;
  const updated = new Intl.DateTimeFormat(isHe ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${a.updated}T12:00:00Z`));

  const done = isHe
    ? [
        'אפשר לנווט בכל האתר עם המקלדת בלבד, ויש סימון פוקוס ברור.',
        'ניגודיות הצבעים של הטקסט עומדת ברמה AA.',
        'האתר בנוי מימין לשמאל בעברית ומשמאל לימין באנגלית.',
        'אין באתר הבהובים או אנימציות שחוזרות על עצמן.',
        'שדות הטפסים מסומנים בתוויות, והודעות שגיאה מופיעות ליד השדה.',
      ]
    : [
        'The whole site can be used with a keyboard alone, with a clear focus outline.',
        'Text colour contrast meets level AA.',
        'The site is laid out right-to-left in Hebrew and left-to-right in English.',
        'There is no flashing content and no looping animation.',
        'Form fields have labels, and error messages appear next to the field.',
      ];
  const limits = isHe
    ? [
        'עמודי התשלום של ספקי התשלום (Bit, PayPal וכרטיס אשראי) אינם בשליטתנו.',
        'לחלק מתמונות המוצרים מהספק אין עדיין טקסט חלופי מפורט.',
      ]
    : [
        'The payment providers’ pages (Bit, PayPal and card) are not under our control.',
        'Some supplier product photos do not have detailed alt text yet.',
      ];

  const contactName = a.coordinatorName;
  const contactPhone = a.phone ?? STORE.phoneDisplay;
  const contactEmail = a.email ?? STORE.email;

  return (
    <div className="max-w-[800px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-8">
      <div>
        <h1 className="t-h1 text-text">{isHe ? 'הצהרת נגישות' : 'Accessibility statement'}</h1>
        <p className="t-meta text-text-muted mt-2">{isHe ? 'עודכן לאחרונה:' : 'Last updated:'} {updated}</p>
      </div>

      <section aria-labelledby="a-target">
        <h2 id="a-target" className="t-h2 text-text mb-2">{isHe ? 'היעד' : 'Target'}</h2>
        <p className="t-body text-text">
          {isHe
            ? <>אנחנו עובדים לפי תקן ישראלי <bdi>ת״י 5568</bdi>, המבוסס על <bdi dir="ltr">WCAG 2.0</bdi> ברמה <bdi dir="ltr">AA</bdi>.</>
            : <>We work to Israeli Standard <bdi>IS 5568</bdi>, based on <bdi dir="ltr">WCAG 2.0</bdi> level <bdi dir="ltr">AA</bdi>.</>}
        </p>
      </section>

      <section aria-labelledby="a-done">
        <h2 id="a-done" className="t-h2 text-text mb-2">{isHe ? 'מה עשינו' : 'What we did'}</h2>
        <ul className="t-body text-text list-disc ps-5 flex flex-col gap-1">{done.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section aria-labelledby="a-limits">
        <h2 id="a-limits" className="t-h2 text-text mb-2">{isHe ? 'מה עוד לא נגיש' : 'Known limits'}</h2>
        <ul className="t-body text-text list-disc ps-5 flex flex-col gap-1">{limits.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section aria-labelledby="a-contact">
        <h2 id="a-contact" className="t-h2 text-text mb-2">{isHe ? 'נתקלתם בבעיה?' : 'Found a problem?'}</h2>
        <p className="t-body text-text">
          {isHe ? 'כתבו לנו ונטפל בזה.' : 'Tell us and we will fix it.'}
          {contactName && <> {isHe ? 'רכז/ת הנגישות:' : 'Accessibility coordinator:'} {contactName}.</>}
        </p>
        <ul className="t-body mt-2">
          <li>
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-[44px] text-text underline underline-offset-4 hover:no-underline">
              {isHe ? 'וואטסאפ' : 'WhatsApp'}
            </a>
          </li>
          {contactPhone && (
            <li>
              <a href={`tel:+${STORE.whatsappE164}`} className="inline-flex items-center min-h-[44px] text-text underline underline-offset-4 hover:no-underline">
                <bdi dir="ltr">{contactPhone}</bdi>
              </a>
            </li>
          )}
          {contactEmail && (
            <li>
              <a href={`mailto:${contactEmail}`} className="inline-flex items-center min-h-[44px] text-text underline underline-offset-4 hover:no-underline">
                <bdi dir="ltr">{contactEmail}</bdi>
              </a>
            </li>
          )}
          <li>
            <Link href={`/${locale}/contact`} className="inline-flex items-center min-h-[44px] text-text underline underline-offset-4 hover:no-underline">
              {isHe ? 'צור קשר' : 'Contact'}
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
