'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Heart, ShoppingBag, Globe, X } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useCartStore } from '@/stores/cart-store';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useAuthStore } from '@/stores/auth-store';
import { cn } from '@/lib/utils';
import type { Dictionary } from '@/i18n/dictionaries';

// SearchBar is heavy (fuzzy matching, Levenshtein, debounce) — lazy-load it
const SearchBar = dynamic(
  () => import('@/components/search/SearchBar').then(m => ({ default: m.SearchBar })),
  {
    ssr: false,
    // Make the placeholder read as a ready search field (icon + prompt) so it
    // never looks "dead" while the heavy fuzzy-search bundle is still loading.
    loading: () => (
      <div
        className="w-full h-11 rounded-full flex items-center gap-2 px-4"
        style={{ backgroundColor: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
        aria-hidden="true"
      >
        <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
        <span className="text-sm truncate" style={{ color: 'var(--text-muted)' }}>Search jerseys, teams, leagues…</span>
      </div>
    ),
  },
);

interface HeaderProps {
  dict: Dictionary;
}

export function Header({ dict: _dict }: HeaderProps) {
  const { locale, isRtl, switchLocale } = useLocale();
  const pathname    = usePathname();
  const router      = useRouter();
  const hydrated    = useHydration();
  const cartCount   = useCartStore((s) => s.items.reduce((n, i) => n + i.quantity, 0));
  const favCount    = useFavoritesStore((s) => s.favoriteIds.length);
  const setCartOpen = useCartStore((s) => s.setCartOpen);
  const authUser    = useAuthStore((s) => s.user);

  const [scrolled,   setScrolled]   = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const toggleLocale = () => switchLocale(locale === 'en' ? 'he' : 'en');

  const isHomePage    = pathname === `/${locale}` || pathname === `/${locale}/`;
  const isAboutPage   = pathname.startsWith(`/${locale}/about`);
  const isFaqPage     = pathname.startsWith(`/${locale}/faq`);

  const handleCollectionsClick = useCallback(() => {
    if (isHomePage) {
      const el = document.getElementById('collections-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    router.push(`/${locale}#collections-section`);
  }, [locale, isHomePage, router]);

  // Derive first name from displayName
  const firstName = hydrated && authUser?.displayName
    ? authUser.displayName.split(' ')[0]
    : null;

  // Icon button shared style helpers
  const iconBtn = 'relative w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-200';

  return (
    <header
      className={cn('fixed top-0 inset-x-0 z-50 h-16 transition-all duration-300')}
      style={
        scrolled
          ? { backgroundColor: 'rgba(10,12,11,0.94)', backdropFilter: 'blur(16px)', borderBottom: '2px solid var(--pitch)' }
          // Subtle top-down scrim keeps the white wordmark/icons legible over
          // light hero imagery before the user scrolls.
          : { background: 'linear-gradient(to bottom, rgba(0,0,0,0.45), rgba(0,0,0,0))' }
      }
    >
      <div className="h-full max-w-[1200px] mx-auto px-4 md:px-6 flex items-center gap-3 md:gap-4">

        {/* ── Logo ─────────────────────────────────────────────── */}
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2 shrink-0 group"
          aria-label="FootJersey home"
        >
          {/* Scoreboard-tag mark */}
          <span
            className="flex items-center justify-center w-7 h-7 rounded-md font-playfair font-black text-[13px] leading-none shrink-0 transition-transform duration-200 group-hover:-rotate-6"
            style={{ backgroundColor: 'var(--pitch)', color: 'var(--ink)' }}
            aria-hidden="true"
          >
            FJ
          </span>
          <span className="font-playfair font-bold text-white text-xl tracking-tight leading-none group-hover:opacity-80 transition-opacity">
            FootJersey
          </span>
          <span
            className="ticket-stub hidden md:flex items-center font-playfair text-[10px] font-extrabold uppercase tracking-[0.1em] self-center px-2.5 py-1 rounded-sm"
            style={{ backgroundColor: 'var(--gold)', color: 'var(--ink)' }}
          >
            IL
          </span>
        </Link>

        {/* ── Desktop nav links ─────────────────────────────────── */}
        <nav className="hidden md:flex items-center gap-1 ms-2">
          <button
            onClick={handleCollectionsClick}
            className="px-3 py-2 rounded-lg text-sm transition-colors duration-200 cursor-pointer"
            style={{ color: 'var(--muted)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--muted)'; }}
          >
            {locale === 'he' ? 'קולקציות' : 'Collections'}
          </button>
          <Link
            href={`/${locale}/about`}
            className="px-3 py-2 rounded-lg text-sm transition-colors duration-200 relative"
            style={{ color: isAboutPage ? '#fff' : 'var(--muted)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = isAboutPage ? '#fff' : 'var(--muted)'; }}
            aria-current={isAboutPage ? 'page' : undefined}
          >
            {locale === 'he' ? 'אודות' : 'About'}
            {isAboutPage && (
              <span className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full" style={{ backgroundColor: 'var(--gold)' }} />
            )}
          </Link>
          <Link
            href={`/${locale}/faq`}
            className="px-3 py-2 rounded-lg text-sm transition-colors duration-200 relative"
            style={{ color: isFaqPage ? '#fff' : 'var(--muted)' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = isFaqPage ? '#fff' : 'var(--muted)'; }}
            aria-current={isFaqPage ? 'page' : undefined}
          >
            FAQ
            {isFaqPage && (
              <span className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full" style={{ backgroundColor: 'var(--gold)' }} />
            )}
          </Link>
        </nav>

        {/* ── Desktop search bar ────────────────────────────────── */}
        <div className="hidden md:flex flex-1 max-w-md mx-auto">
          <SearchBar className="w-full" />
        </div>

        {/* ── Right icon cluster ────────────────────────────────── */}
        <div className="flex items-center gap-0.5 ms-auto">

          {/* Mobile: search icon */}
          <button
            className={cn(iconBtn, 'md:hidden')}
            style={{ color: 'var(--text-muted)' }}
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Auth: Sign Up or Hello [Name] — farthest left in cluster */}
          <Link
            href={hydrated && authUser ? `/${locale}/profile` : `/${locale}/auth`}
            className="flex items-center px-3 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 shrink-0 min-h-[44px]"
            style={{
              color: hydrated && firstName ? 'var(--pitch-light)' : '#fff',
              backgroundColor: hydrated && firstName ? 'transparent' : 'var(--flare)',
              border: hydrated && firstName ? '1px solid var(--pitch)' : '1px solid transparent',
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              if (hydrated && firstName) {
                el.style.backgroundColor = 'rgba(30,157,75,0.15)';
              } else {
                el.style.backgroundColor = 'var(--flare-hover)';
              }
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              if (hydrated && firstName) {
                el.style.backgroundColor = 'transparent';
              } else {
                el.style.backgroundColor = 'var(--flare)';
              }
            }}
          >
            {hydrated && firstName
              ? (locale === 'he' ? `שלום ${firstName}` : `Hello ${firstName}`)
              : (locale === 'he' ? 'הרשמה' : 'Sign Up')}
          </Link>

          {/* Language toggle */}
          <button
            onClick={toggleLocale}
            className="flex items-center gap-1 px-2.5 py-2.5 rounded-xl text-[11px] font-bold tracking-wider transition-all duration-200 min-h-[44px]"
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}
            aria-label={`Switch to ${locale === 'en' ? 'Hebrew' : 'English'}`}
            onMouseEnter={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.color       = '#fff';
              el.style.borderColor = 'rgba(255,255,255,0.3)';
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget as HTMLElement;
              el.style.color       = 'var(--muted)';
              el.style.borderColor = 'var(--border)';
            }}
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:block">{locale === 'en' ? 'HE' : 'EN'}</span>
          </button>

          {/* Favorites */}
          <Link
            href={`/${locale}/favorites`}
            className={iconBtn}
            style={{ color: 'var(--text-muted)' }}
            aria-label={
              hydrated && favCount > 0
                ? locale === 'he' ? `מועדפים (${favCount})` : `Favorites (${favCount})`
                : locale === 'he' ? 'מועדפים' : 'Favorites'
            }
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
          >
            <Heart className="w-5 h-5" aria-hidden="true" />
            {hydrated && favCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 w-[17px] h-[17px] rounded-full flex items-center justify-center text-[9px] font-black text-black"
                style={{ backgroundColor: 'var(--gold)' }}
                aria-hidden="true"
              >
                {favCount > 9 ? '9+' : favCount}
              </span>
            )}
          </Link>

          {/* Cart */}
          <button
            className={iconBtn}
            style={{ color: 'var(--text-muted)' }}
            onClick={() => setCartOpen(true)}
            aria-label={
              hydrated && cartCount > 0
                ? locale === 'he' ? `סל קניות (${cartCount} פריטים)` : `Open cart (${cartCount} item${cartCount === 1 ? '' : 's'})`
                : locale === 'he' ? 'פתח סל קניות' : 'Open cart'
            }
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = '#fff'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
          >
            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
            {hydrated && cartCount > 0 && (
              <span
                key={cartCount}
                className="cart-badge-pop absolute top-1.5 right-1.5 w-[17px] h-[17px] rounded-full flex items-center justify-center text-[9px] font-black text-black"
                style={{ backgroundColor: 'var(--cta)' }}
                aria-hidden="true"
              >
                {cartCount > 9 ? '9+' : cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ── Mobile search overlay ─────────────────────────────── */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-[80] flex flex-col"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          <div className="flex items-center gap-3 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex-1">
              <SearchBar mobile onClose={() => setSearchOpen(false)} />
            </div>
            <button
              onClick={() => setSearchOpen(false)}
              className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
