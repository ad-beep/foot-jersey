import Link from 'next/link';
import { ALL_MYSTERY_JERSEYS, MAIN_MYSTERY_IDS, MYSTERY_ACCENT } from '@/lib/mystery-jerseys';
import { STORE } from '@/config/store';

const boxes = ALL_MYSTERY_JERSEYS.filter((j) => MAIN_MYSTERY_IDS.has(j.id));
const fromPrice = Math.min(...boxes.map((b) => b.price));

// Dark band so it reads as its own thing. Every fact here is real: the box
// names, their prices, and how it works. No "often sells out", no counts,
// unless the owner fills a real delivered count in store.ts.
export function HomeMysteryBox({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const delivered = STORE.stats.mysteryBoxesDelivered;

  return (
    <section className="mt-12 md:mt-16 bg-inverse text-on-inverse" aria-labelledby="mb-heading">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          {delivered !== null && (
            <p className="t-meta mb-3">
              {isHe ? <><bdi dir="ltr">{delivered}</bdi> קופסאות נשלחו</> : <><bdi dir="ltr">{delivered}</bdi> boxes delivered</>}
            </p>
          )}
          <h2 id="mb-heading" className="hero-wordmark !text-[clamp(3rem,1rem+9vw,6.5rem)]">
            {isHe ? 'קופסת הפתעה' : 'Mystery box'}
          </h2>
          <p className="t-body mt-4 max-w-[46ch]">
            {isHe
              ? 'בוחרים קטגוריה ומידה, ומקבלים חולצה שלא יודעים מראש איזו. כל קופסה היא חולצה אחת.'
              : "Pick a category and your size, and get a shirt you don't know in advance. Each box is one shirt."}
          </p>
        </div>

        <div className="md:text-end">
          <p className="t-meta">{isHe ? 'החל מ-' : 'From '}<bdi dir="ltr" className="t-price">₪{fromPrice}</bdi></p>
          <Link
            href={`/${locale}/mystery-box`}
            className="t-label mt-3 inline-flex items-center justify-center h-14 px-8 hover:underline underline-offset-4"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
          >
            {isHe ? 'לבחירת קופסה' : 'Choose your box'}
          </Link>
        </div>

        <ul className="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-t border-[color:var(--text-muted)]">
          {boxes.map((b) => {
            const a = MYSTERY_ACCENT[b.id];
            return (
              <li key={b.id}>
                <Link
                  href={`/${locale}/product/${b.id}`}
                  className="flex flex-col justify-between min-h-[120px] py-4 pe-4 border-b border-[color:var(--text-muted)] hover:underline underline-offset-4"
                >
                  <span className="t-label">{isHe ? a?.labelHe ?? b.teamName : a?.labelEn ?? b.teamName}</span>
                  <span className="flex items-baseline justify-between gap-2 mt-3">
                    <span className="t-meta opacity-80"><bdi>{isHe ? a?.hintHe : a?.hintEn}</bdi></span>
                    <bdi dir="ltr" className="t-price">₪{b.price}</bdi>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
