import Link from 'next/link';
import { whatsappUrl } from '@/config/store';

// The "where to next" row on every error and not-found page: the places a
// shopper most likely wanted, plus a human on WhatsApp.
export function RecoveryLinks({ locale, showCart = true }: { locale: 'he' | 'en'; showCart?: boolean }) {
  const isHe = locale === 'he';
  const link = 't-label inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline';
  return (
    <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
      <li><Link href={`/${locale}`} className={link}>{isHe ? 'לדף הבית' : 'Home page'}</Link></li>
      <li><Link href={`/${locale}/discover`} className={link}>{isHe ? 'לכל החולצות' : 'All shirts'}</Link></li>
      {showCart && <li><Link href={`/${locale}/cart`} className={link}>{isHe ? 'לעגלה שלי' : 'My cart'}</Link></li>}
      <li><Link href={`/${locale}/track-order`} className={link}>{isHe ? 'מעקב הזמנה' : 'Track an order'}</Link></li>
      <li>
        <a href={whatsappUrl(isHe ? 'היי, נתקלתי בבעיה באתר' : 'Hi, I ran into a problem on the site')} target="_blank" rel="noopener noreferrer" className={link}>
          {isHe ? 'לדבר איתנו בוואטסאפ' : 'Talk to us on WhatsApp'}
        </a>
      </li>
    </ul>
  );
}
