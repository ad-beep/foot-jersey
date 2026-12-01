'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Shirt, User, ShoppingBag } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useCartStore } from '@/stores/cart-store';
import { useAuthStore } from '@/stores/auth-store';
import { whatsappUrl } from '@/config/store';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';

const item = 'flex-1 flex flex-col items-center justify-center gap-1 min-w-0 text-[12px] leading-none';

export function Dock() {
  const { locale } = useLocale();
  const pathname = usePathname();
  const hydrated = useHydration();
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const authUser = useAuthStore((s) => s.user);
  const isHe = locale === 'he';
  const base = `/${locale}`;

  // Product and cart pages carry their own bottom actions.
  if (pathname.startsWith(`${base}/product/`) || pathname.startsWith(`${base}/cart`)) return null;

  const isHome = pathname === base || pathname === `${base}/`;
  const isShirts = pathname.startsWith(`${base}/discover`) || pathname.startsWith(`${base}/category`);
  const isAccount = pathname.startsWith(`${base}/profile`) || pathname.startsWith(`${base}/auth`);
  const accountHref = hydrated && authUser ? `${base}/profile` : `${base}/auth`;
  const count = hydrated ? cartCount : 0;

  const cls = (active: boolean) => `${item} ${active ? 'text-text font-semibold' : 'text-text-muted font-medium'}`;
  const sw = (active: boolean) => (active ? 2.25 : 1.75);

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg border-t border-border"
      style={{ height: 'calc(var(--dock-h) + env(safe-area-inset-bottom))', paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label={isHe ? 'ניווט תחתון' : 'Bottom navigation'}
    >
      <div className="flex h-16">
        <Link href={base} className={cls(isHome)} aria-current={isHome ? 'page' : undefined}>
          <Home className="w-6 h-6" strokeWidth={sw(isHome)} aria-hidden="true" />
          <span>{isHe ? 'בית' : 'Home'}</span>
        </Link>
        <Link href={`${base}/discover`} className={cls(isShirts)} aria-current={isShirts ? 'page' : undefined}>
          <Shirt className="w-6 h-6" strokeWidth={sw(isShirts)} aria-hidden="true" />
          <span>{isHe ? 'חולצות' : 'Shirts'}</span>
        </Link>
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className={cls(false)}
          aria-label={isHe ? 'וואטסאפ (נפתח בחלון חדש)' : 'WhatsApp (opens in a new tab)'}
        >
          <WhatsAppIcon className="w-6 h-6" />
          <span>{isHe ? 'וואטסאפ' : 'WhatsApp'}</span>
        </a>
        <Link href={accountHref} className={cls(isAccount)} aria-current={isAccount ? 'page' : undefined}>
          <User className="w-6 h-6" strokeWidth={sw(isAccount)} aria-hidden="true" />
          <span>{isHe ? 'חשבון' : 'Account'}</span>
        </Link>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className={cls(false)}
          aria-label={count > 0 ? (isHe ? `סל (${count})` : `Cart (${count})`) : undefined}
        >
          <span className="relative">
            <ShoppingBag className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
            {count > 0 && (
              <span
                className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-inverse text-on-inverse text-[12px] font-bold leading-[18px] text-center tabular-nums"
                aria-hidden="true"
              >
                {count > 9 ? '9+' : count}
              </span>
            )}
          </span>
          <span>{isHe ? 'סל' : 'Cart'}</span>
        </button>
      </div>
    </nav>
  );
}
