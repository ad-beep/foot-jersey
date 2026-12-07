import { Lock, ShieldCheck, MessageCircle, RefreshCw } from 'lucide-react';
import { STORE, whatsappUrl } from '@/config/store';

// The four promises the shop can actually keep, said plainly. Used on the
// homepage, the product page and at checkout. Every line must stay true:
// no badges or claims we can't back up.
type Point = { icon: typeof Lock; he: string; en: string; subHe: string; subEn: string; href?: string };

const POINTS: Point[] = [
  {
    icon: Lock,
    he: 'תשלום מאובטח',
    en: 'Secure payment',
    subHe: 'כרטיס ו-PayPal עוברים בעמוד התשלום המאובטח של PayPal. אנחנו לא רואים ולא שומרים פרטי כרטיס.',
    subEn: "Card and PayPal go through PayPal's secure checkout. We never see or store your card details.",
  },
  {
    icon: ShieldCheck,
    he: 'הפרטים שלכם חסויים',
    en: 'Your details stay private',
    subHe: 'משתמשים בהם רק כדי לשלוח את ההזמנה. לא מוכרים ולא מעבירים לאף אחד.',
    subEn: 'Used only to ship your order. Never sold or passed on.',
  },
  {
    icon: RefreshCw,
    he: 'מוצר פגום? מוחלף בחינם',
    en: 'Faulty? Replaced free',
    subHe: 'הגיעה חולצה פגומה או לא נכונה? שלחו תמונה בוואטסאפ ונחליף אותה.',
    subEn: 'Wrong or faulty shirt? Send us a photo on WhatsApp and we replace it.',
  },
  {
    icon: MessageCircle,
    he: 'אנשים אמיתיים בוואטסאפ',
    en: 'Real people on WhatsApp',
    subHe: 'שאלה לפני או אחרי ההזמנה? כתבו לנו ונענה.',
    subEn: 'A question before or after you order? Message us and we answer.',
    href: whatsappUrl(),
  },
];

export function TrustPoints({ locale, compact = false, className = '' }: { locale: 'he' | 'en'; compact?: boolean; className?: string }) {
  const isHe = locale === 'he';
  return (
    <ul className={`grid gap-3 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'} ${className}`}>
      {POINTS.map((p) => {
        const Icon = p.icon;
        const title = isHe ? p.he : p.en;
        return (
          <li key={p.en} className="flex items-start gap-3">
            <Icon className="w-5 h-5 mt-0.5 shrink-0 text-text" aria-hidden="true" />
            <div>
              <p className="t-label text-text">
                {p.href ? (
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:underline">{title}</a>
                ) : title}
              </p>
              {!compact && <p className="t-meta text-text-muted mt-0.5">{isHe ? p.subHe : p.subEn}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// Social proof that exists today: the shop's real social accounts.
export function SocialLinks({ locale, className = '' }: { locale: 'he' | 'en'; className?: string }) {
  const isHe = locale === 'he';
  const links = [
    { label: 'TikTok', href: STORE.tiktok },
    { label: 'Instagram', href: STORE.instagram },
    { label: isHe ? 'וואטסאפ' : 'WhatsApp', href: whatsappUrl() },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));
  return (
    <p className={`t-meta text-text-muted ${className}`}>
      {isHe ? 'עקבו אחרינו וראו הזמנות אמיתיות של לקוחות: ' : 'Follow us and see real customer orders: '}
      {links.map((l, i) => (
        <span key={l.label}>
          {i > 0 && ' · '}
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-text underline underline-offset-4 hover:no-underline">{l.label}</a>
        </span>
      ))}
    </p>
  );
}
