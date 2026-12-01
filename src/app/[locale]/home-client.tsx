import Link from 'next/link';
import { HomeIntro } from '@/components/home/HomeIntro';
import { HomeChips, type TeamChip } from '@/components/home/HomeChips';
import { EditorialTile } from '@/components/home/EditorialTile';
import { ProductWall } from '@/components/listing/ProductWall';
import type { Jersey, Locale } from '@/types';

interface HomeProps {
  locale: Locale;
  teams: TeamChip[];
  bestSellers: Jersey[];
  newest: Jersey[];
  total: number;
}

// The homepage is the shop: one line, the chips, then the wall. Four sections at most.
export default function Home({ locale, teams, bestSellers, newest, total }: HomeProps) {
  const isHe = locale === 'he';
  return (
    <>
      <HomeIntro locale={locale} />
      <HomeChips locale={locale} teams={teams} />

      {bestSellers.length >= 8 && (
        <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 md:pt-12" aria-labelledby="best-heading">
          <h2 id="best-heading" className="t-h2 text-text mb-4">{isHe ? 'הכי נמכרות' : 'Best sellers'}</h2>
          <ProductWall jerseys={bestSellers.slice(0, 8)} priorityCount={4} />
        </section>
      )}

      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 md:pt-12 pb-8 md:pb-12" aria-labelledby="new-heading">
        <h2 id="new-heading" className="t-h2 text-text mb-4">{isHe ? 'נוספו לאחרונה' : 'Just added'}</h2>
        <ProductWall
          jerseys={newest}
          priorityCount={bestSellers.length >= 8 ? 0 : 4}
          insert={{ at: 7, node: <EditorialTile locale={locale} /> }}
        />
        <div className="mt-10 flex justify-center">
          <Link
            href={`/${locale}/discover`}
            className="t-label inline-flex items-center h-14 px-6 bg-inverse text-on-inverse hover:underline underline-offset-4"
          >
            {isHe ? <>לכל <bdi dir="ltr">{total}</bdi> החולצות</> : <>All <bdi dir="ltr">{total}</bdi> shirts</>}
          </Link>
        </div>
      </section>
    </>
  );
}
