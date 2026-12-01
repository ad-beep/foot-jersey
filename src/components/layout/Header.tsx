'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Heart, ShoppingBag, User } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useCartStore } from '@/stores/cart-store';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useAuthStore } from '@/stores/auth-store';
import { whatsappUrl } from '@/config/store';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import type { Dictionary } from '@/i18n/dictionaries';

// Until the search bundle loads, a plain GET form does the job (works without JS).
function SearchFallback() {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  return (
    <form action={`/${locale}/discover`} method="get" role="search" className="relative w-full">
      <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-5 h-5 pointer-events-none text-text-muted" aria-hidden="true" />
      <input
        name="q"
        type="search"
        enterKeyHint="search"
        placeholder={isHe ? 'קבוצה, נבחרת או עונה' : 'Team, nation or season'}
        aria-label={isHe ? 'חיפוש חולצות' : 'Search shirts'}
        className="t-body w-full h-11 ps-10 pe-4 bg-surface text-text placeholder:text-text-muted border border-transparent focus-visible:border-border-strong"
      />
    </form>
  );
}

const SearchBar = dynamic(
  () => import('@/components/search/SearchBar').then((m) => ({ default: m.SearchBar })),
  { ssr: false, loading: () => <SearchFallback /> },
);

interface HeaderProps {
  dict: Dictionary;
}

const NAV = [
  { he: 'חולצות', en: 'Shirts', path: '/discover' },
  { he: 'נבחרות', en: 'Nations', path: '/category/national_teams' },
  { he: 'רטרו', en: 'Retro', path: '/category/retro' },
  { he: 'ילדים', en: 'Kids', path: '/category/kids' },
  { he: 'קופסת הפתעה', en: 'Mystery box', path: '/mystery-box' },
] as const;

const iconBtn = 'relative inline-flex items-center justify-center w-11 h-11 text-text hover:bg-surface';

function CountDot({ n }: { n: number }) {
  return (
    <span
      className="absolute top-1 end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-inverse text-on-inverse text-[12px] font-bold leading-[18px] text-center tabular-nums"
      aria-hidden="true"
    >
      {n > 9 ? '9+' : n}
    </span>
  );
}

export function Header({ dict: _dict }: HeaderProps) {
  const { locale } = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydration();
  const cartCount = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const favCount = useFavoritesStore((s) => s.favoriteIds.length);
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const authUser = useAuthStore((s) => s.user);
  const isHe = locale === 'he';

  // Same page in the other language, query string kept.
  const otherLocale = isHe ? 'en' : 'he';
  const segments = pathname.split('/');
  segments[1] = otherLocale;
  const otherPath = segments.join('/') || `/${otherLocale}`;
  const switchLang = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    router.push(`${otherPath}${window.location.search}`);
  };

  const showCount = (n: number) => hydrated && n > 0;
  const accountHref = hydrated && authUser ? `/${locale}/profile` : `/${locale}/auth`;

  const langLink = (
    <Link
      href={otherPath}
      onClick={switchLang}
      hrefLang={otherLocale}
      lang={otherLocale}
      className="t-label inline-flex items-center h-11 px-2 text-text underline-offset-4 hover:underline"
    >
      {isHe ? 'English' : 'עברית'}
    </Link>
  );

  const favLink = (
    <Link
      href={`/${locale}/favorites`}
      className={iconBtn}
      aria-label={
        showCount(favCount)
          ? isHe ? `מועדפים (${favCount})` : `Favourites (${favCount})`
          : isHe ? 'מועדפים' : 'Favourites'
      }
    >
      <Heart className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
      {showCount(favCount) && <CountDot n={favCount} />}
    </Link>
  );

  const cartBtn = (
    <button
      type="button"
      className={iconBtn}
      onClick={() => setCartOpen(true)}
      aria-label={
        showCount(cartCount)
          ? isHe ? `סל (${cartCount})` : `Cart (${cartCount})`
          : isHe ? 'סל' : 'Cart'
      }
    >
      <ShoppingBag className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
      {showCount(cartCount) && <CountDot n={cartCount} />}
    </button>
  );

  const wordmark = (
    <Link
      href={`/${locale}`}
      dir="ltr"
      className="shrink-0 inline-flex items-center h-11 text-[18px] leading-none font-extrabold text-text [font-stretch:75%]"
    >
      FootJersey
    </Link>
  );

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-bg border-b border-border">
      {/* ── Mobile (<768): row 1 + always-visible search ── */}
      <div className="md:hidden">
        <div className="h-14 px-4 flex items-center gap-1">
          {wordmark}
          <div className="ms-auto flex items-center">
            {langLink}
            {favLink}
            {cartBtn}
          </div>
        </div>
        <div className="px-4 pb-2">
          <SearchBar className="w-full" />
        </div>
      </div>

      {/* ── Desktop (≥768): one 64px row ── */}
      <div className="hidden md:flex h-16 max-w-[1280px] mx-auto px-6 items-center gap-4">
        {wordmark}

        <nav className="flex items-center" aria-label={isHe ? 'ראשי' : 'Main'}>
          {NAV.map((item, i) => {
            const href = `/${locale}${item.path}`;
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={item.path}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`t-label ${i < 2 ? 'inline-flex' : 'hidden lg:inline-flex'} items-center h-11 px-2 lg:px-3 text-text underline-offset-[6px] hover:underline aria-[current=page]:underline`}
              >
                {isHe ? item.he : item.en}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1 min-w-0 max-w-xs lg:max-w-md">
          <SearchBar className="w-full" />
        </div>

        <div className="ms-auto flex items-center">
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="t-label inline-flex items-center gap-2 h-11 px-2 text-text underline-offset-4 hover:underline"
            aria-label={isHe ? 'וואטסאפ (נפתח בחלון חדש)' : 'WhatsApp (opens in a new tab)'}
          >
            <WhatsAppIcon className="w-5 h-5" />
            <span className="hidden lg:inline">{isHe ? 'וואטסאפ' : 'WhatsApp'}</span>
          </a>
          {langLink}
          <Link href={accountHref} className={iconBtn} aria-label={isHe ? 'חשבון' : 'Account'}>
            <User className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
          {favLink}
          {cartBtn}
        </div>
      </div>
    </header>
  );
}
