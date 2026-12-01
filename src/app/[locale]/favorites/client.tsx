'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from '@/hooks/useLocale';
import { useHydration } from '@/hooks/useHydration';
import { useFavoritesStore } from '@/stores/favorites-store';
import { useAuthStore } from '@/stores/auth-store';
import { ProductWall } from '@/components/listing/ProductWall';
import type { Jersey } from '@/types';

interface FavoritesClientProps {
  allJerseys: Jersey[];
}

const linkBtn = 't-label inline-flex items-center h-12 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4';

export default function FavoritesClient({ allJerseys }: FavoritesClientProps) {
  const { locale } = useLocale();
  const hydrated = useHydration();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const user = useAuthStore((s) => s.user);
  const isHe = locale === 'he';

  const liked = useMemo(() => allJerseys.filter((j) => favoriteIds.includes(j.id)), [allJerseys, favoriteIds]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8">
      <h1 className="t-h1 text-text">{isHe ? 'מועדפים' : 'Favourites'}</h1>

      {!hydrated ? (
        <ProductWall jerseys={[]} loading className="mt-6" />
      ) : liked.length === 0 ? (
        <div className="mt-4 max-w-prose">
          <p className="t-body text-text">
            {isHe ? 'עוד לא שמרתם חולצות. לחצו על הלב בכרטיס של חולצה כדי לשמור אותה כאן.' : "You haven't saved any shirts yet. Tap the heart on a shirt to keep it here."}
          </p>
          <Link href={`/${locale}/discover`} className={`${linkBtn} mt-6`}>{isHe ? 'לכל החולצות' : 'All shirts'}</Link>
        </div>
      ) : (
        <>
          <p className="t-meta text-text-muted mt-2">
            {isHe ? <><bdi dir="ltr">{liked.length}</bdi> חולצות</> : <><bdi dir="ltr">{liked.length}</bdi> shirts</>}
          </p>
          {!user && (
            <p className="t-meta text-text-muted mt-1">
              {isHe ? 'שמורים במכשיר הזה. ' : 'Saved on this device. '}
              <Link href={`/${locale}/auth`} className="text-link underline underline-offset-4 hover:no-underline">
                {isHe ? 'התחברו כדי לשמור אותם בכל מכשיר' : 'Sign in to keep them on every device'}
              </Link>
            </p>
          )}
          <ProductWall jerseys={liked} className="mt-6" />
        </>
      )}
    </div>
  );
}
