import { PRICES, SHIPPING_POLICY } from '@/lib/constants';

// Every number here comes from config, so the line can't drift from the prices.
const shirtFrom = Math.min(
  PRICES.regular, PRICES.retro, PRICES.special, PRICES.world_cup, PRICES.kids,
);

export function HomeIntro({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const name = PRICES.customization.nameAndNumber;
  const { min, max } = SHIPPING_POLICY.deliveryTime;
  const freeFrom = SHIPPING_POLICY.freeShippingMinItems;

  return (
    <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6 md:pt-10">
      <h1 className="t-display text-text md:max-w-[24ch]">
        {isHe ? (
          <>חולצות כדורגל מ-<bdi dir="ltr">₪{shirtFrom}</bdi>. שם ומספר ב-<bdi dir="ltr">₪{name}</bdi>. מגיע תוך <bdi dir="ltr">{min}–{max}</bdi> שבועות.</>
        ) : (
          <>Football shirts from <bdi dir="ltr">₪{shirtFrom}</bdi>. Name and number, <bdi dir="ltr">₪{name}</bdi>. Arrives in <bdi dir="ltr">{min}–{max}</bdi> weeks.</>
        )}
      </h1>
      <p className="t-meta text-text-muted mt-2">
        {isHe
          ? <>רפליקות בגרסת אוהד, מיוצרות בהזמנה. משלוח חינם מ-<bdi dir="ltr">{freeFrom}</bdi> חולצות.</>
          : <>Fan-version replicas, made to order. Free shipping from <bdi dir="ltr">{freeFrom}</bdi> shirts.</>}
      </p>
    </section>
  );
}
