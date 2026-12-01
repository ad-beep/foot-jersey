import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE_URL, SHIPPING_POLICY } from '@/lib/constants';
import { ALL_MYSTERY_JERSEYS, MAIN_MYSTERY_IDS, MYSTERY_ACCENT } from '@/lib/mystery-jerseys';
import { STORE } from '@/config/store';
import type { Jersey } from '@/types';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'קופסת הפתעה' : 'Mystery box',
    description: isHe
      ? 'בוחרים סוג קופסה ומידה, ואנחנו בוחרים את החולצה. מ-₪90.'
      : 'You pick the box and the size, we pick the shirt. From ₪90.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/mystery-box`,
      languages: { en: `${SITE_URL}/en/mystery-box`, he: `${SITE_URL}/he/mystery-box` },
    },
  };
}

function BoxRow({ j, locale }: { j: Jersey; locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const m = MYSTERY_ACCENT[j.id];
  const facts = STORE.mysteryBoxes[j.id];
  const can = facts ? (isHe ? facts.canHe : facts.canEn) : m ? (isHe ? m.insideHe : m.insideEn) : [];
  const cannot = facts ? (isHe ? facts.cannotHe : facts.cannotEn) : [];
  const name = m ? (isHe ? m.labelHe : m.labelEn) : j.teamName;
  return (
    <li className="border-t border-border py-4 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 md:gap-8 items-start">
      <div>
        <h3 className="t-title text-text">{name}</h3>
        {can.length > 0 && (
          <>
            <p className="t-meta text-text mt-2">{isHe ? 'מה יכול להגיע:' : 'What you can get:'}</p>
            <ul className="t-meta text-text-muted list-disc ps-5">{can.map((x) => <li key={x}>{x}</li>)}</ul>
          </>
        )}
        {cannot.length > 0 && (
          <>
            <p className="t-meta text-text mt-2">{isHe ? 'מה לא יגיע:' : 'What you won’t get:'}</p>
            <ul className="t-meta text-text-muted list-disc ps-5">{cannot.map((x) => <li key={x}>{x}</li>)}</ul>
          </>
        )}
      </div>
      <div className="flex items-center gap-4 md:flex-col md:items-end">
        <bdi dir="ltr" className="t-price text-text">₪{j.price}</bdi>
        <Link
          href={`/${locale}/product/${j.id}`}
          className="t-label inline-flex items-center h-11 px-4 bg-inverse text-on-inverse hover:underline underline-offset-4"
        >
          {isHe ? 'בחירת מידה' : 'Choose a size'}
        </Link>
      </div>
    </li>
  );
}

export default function MysteryBoxPage({ params }: { params: { locale: string } }) {
  const locale = params.locale === 'he' ? 'he' : 'en';
  const isHe = locale === 'he';
  const main = ALL_MYSTERY_JERSEYS.filter((j) => MAIN_MYSTERY_IDS.has(j.id));
  const league = ALL_MYSTERY_JERSEYS.filter((j) => !MAIN_MYSTERY_IDS.has(j.id));
  const { min, max } = SHIPPING_POLICY.deliveryTime;

  return (
    <div className="max-w-[1000px] mx-auto px-4 md:px-6 py-8 md:py-12 flex flex-col gap-10">
      <div>
        <h1 className="t-h1 text-text">{isHe ? 'קופסת הפתעה' : 'Mystery box'}</h1>
        <p className="t-body text-text mt-2 max-w-prose">
          {isHe
            ? <>אתם בוחרים סוג קופסה ומידה. אנחנו בוחרים חולצה אחת מאותו סוג. אי אפשר לבחור קבוצה. מגיע תוך <bdi dir="ltr">{min}–{max}</bdi> שבועות.</>
            : <>You pick the type of box and the size. We pick one shirt of that type. You can’t choose the team. Arrives in <bdi dir="ltr">{min}–{max}</bdi> weeks.</>}
        </p>
      </div>

      <section aria-labelledby="mb-main">
        <h2 id="mb-main" className="t-h2 text-text mb-2">{isHe ? 'הקופסאות' : 'The boxes'}</h2>
        <ul className="border-b border-border">{main.map((j) => <BoxRow key={j.id} j={j} locale={locale} />)}</ul>
      </section>

      <section aria-labelledby="mb-league">
        <h2 id="mb-league" className="t-h2 text-text mb-2">{isHe ? 'לפי ליגה' : 'By league'}</h2>
        <ul className="border-b border-border">{league.map((j) => <BoxRow key={j.id} j={j} locale={locale} />)}</ul>
      </section>

      <section aria-labelledby="mb-how">
        <h2 id="mb-how" className="t-h2 text-text mb-2">{isHe ? 'איך זה עובד' : 'How it works'}</h2>
        <ol className="t-body text-text list-decimal ps-5 flex flex-col gap-1">
          {(isHe
            ? ['בוחרים קופסה ומידה. אפשר להוסיף שם ומספר.', 'אנחנו בוחרים חולצה אחת בגרסת אוהד מאותו סוג.', 'החולצה מיוצרת ונשלחת אליכם.']
            : ['Pick a box and a size. You can add a name and number.', 'We pick one fan-version shirt of that type.', 'The shirt is made and shipped to you.']
          ).map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>
    </div>
  );
}
