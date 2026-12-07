import { HomeHero } from '@/components/home/HomeHero';
import { HomeMostWanted, type MostWantedSource } from '@/components/home/HomeMostWanted';
import { HomeChips, type TeamChip } from '@/components/home/HomeChips';
import { HomeMysteryBox } from '@/components/home/HomeMysteryBox';
import { HomeReviews } from '@/components/home/HomeReviews';
import { HomeFaq } from '@/components/home/HomeFaq';
import { TrustPoints, SocialLinks } from '@/components/trust/TrustPoints';
import type { HomeReview } from '@/lib/recent-reviews';
import type { Jersey, Locale } from '@/types';

interface HomeProps {
  locale: Locale;
  teams: TeamChip[];
  mostWanted: Jersey[];
  mostWantedSource: MostWantedSource;
  videoUrl: string | null;
  reviews: HomeReview[];
}

// Landing page. The only shirts shown are the Most Wanted ring; everything
// else routes people into the shop.
export default function Home({ locale, teams, mostWanted, mostWantedSource, videoUrl, reviews }: HomeProps) {
  return (
    <>
      <HomeHero locale={locale} />
      <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-8 md:pt-10" aria-label={locale === 'he' ? 'למה לקנות אצלנו' : 'Why shop with us'}>
        <TrustPoints locale={locale} />
        <SocialLinks locale={locale} className="mt-4" />
      </section>
      <HomeMostWanted locale={locale} jerseys={mostWanted} source={mostWantedSource} videoUrl={videoUrl} />
      <HomeChips locale={locale} teams={teams} />
      <HomeMysteryBox locale={locale} />
      <HomeReviews locale={locale} reviews={reviews} />
      <HomeFaq locale={locale} />
    </>
  );
}
