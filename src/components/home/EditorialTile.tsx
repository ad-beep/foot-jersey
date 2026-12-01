import Link from 'next/link';
import { SHIPPING_POLICY } from '@/lib/constants';

// One honest tile inside the wall: why delivery takes as long as it does.
export function EditorialTile({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const { min, max } = SHIPPING_POLICY.deliveryTime;
  return (
    <div className="aspect-[4/5] bg-surface p-4 md:p-6 flex flex-col justify-between">
      <p className="t-title text-text">
        {isHe
          ? <>למה <bdi dir="ltr">{min}–{max}</bdi> שבועות? כל חולצה מיוצרת ומודפסת אחרי שהזמנתם, ואז נשלחת אליכם.</>
          : <>Why <bdi dir="ltr">{min}–{max}</bdi> weeks? Each shirt is made and printed after you order, then shipped to you.</>}
      </p>
      <Link href={`/${locale}/shipping`} className="t-label self-start inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
        {isHe ? 'משלוח' : 'Shipping'}
      </Link>
    </div>
  );
}
