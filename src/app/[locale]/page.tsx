import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@/i18n/config';
import { SITE_URL } from '@/lib/constants';
import { fetchJerseys } from '@/lib/google-sheets';
import { getTopSellingJerseyIds } from '@/lib/product-sales';
import { TEAM_DICTIONARY } from '@/data/team-dictionary';
import type { TeamChip } from '@/components/home/HomeChips';
import type { MostWantedSource } from '@/components/home/HomeMostWanted';
import { getRecentVerifiedReviews } from '@/lib/recent-reviews';
import { STORE } from '@/config/store';
import Home from './home-client';
import type { Locale, Jersey } from '@/types';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: {
      absolute: isHe ? 'FootJersey · חולצות כדורגל באיכות גבוהה' : 'FootJersey · High-quality football shirts',
    },
    description: isHe
      ? 'חולצות כדורגל באיכות גבוהה מכל הליגות והנבחרות, מיוצרות בהזמנה. שם ומספר ב-₪10, משלוח לכל הארץ.'
      : 'High-quality football shirts from every league and nation, made to order. Name and number for ₪10, shipped across Israel.',
    alternates: {
      canonical: `${SITE_URL}/${params.locale}`,
      languages: { en: `${SITE_URL}/en`, he: `${SITE_URL}/he` },
    },
  };
}

const norm = (s: string) => s.replace(/[’‘`]/g, "'");

/** Top clubs and nations by product count, matched through the team dictionary. */
function topTeams(jerseys: Jersey[], n: number): TeamChip[] {
  const byEn = new Map<string, TeamChip>();
  const names = jerseys.map((j) => norm(j.teamName));
  for (const [heRaw, en] of TEAM_DICTIONARY) {
    const he = norm(heRaw);
    const count = names.filter((name) => name.includes(he)).length;
    const prev = byEn.get(en);
    if (!prev || count > prev.count) byEn.set(en, { he, en, count });
  }
  // A longer name that contains a shorter one ("אינטר מילאן" ⊃ "מילאן") would double-count; keep the larger.
  return Array.from(byEn.values())
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}

export default async function HomePage({ params }: { params: { locale: string } }) {
  if (!isValidLocale(params.locale)) notFound();
  const locale: Locale = params.locale as Locale;

  let jerseys: Jersey[] = [];
  try {
    jerseys = await fetchJerseys();
  } catch {
    jerseys = [];
  }
  const sellable = jerseys.filter((j) => j.type !== 'mystery');

  const byId = new Map(sellable.map((j) => [j.id, j]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((j): j is Jersey => !!j);

  // Most Wanted, in order of preference, always labelled for what it really is:
  // the shirts from the latest promoted video, then real best sellers (from paid
  // orders), then the newest shirts.
  let mostWanted = pick(STORE.featuredFromVideo.productIds);
  let mostWantedSource: MostWantedSource = 'video';
  if (mostWanted.length === 0) {
    const topIds = await getTopSellingJerseyIds(15).catch(() => [] as string[]);
    mostWanted = pick(topIds);
    mostWantedSource = 'best';
  }
  if (mostWanted.length < 5) {
    const time = (j: Jersey) => new Date(j.createdAt).getTime() || 0;
    mostWanted = [...sellable].sort((a, b) => time(b) - time(a)).slice(0, 15);
    mostWantedSource = 'new';
  }

  const reviews = await getRecentVerifiedReviews(9);

  return (
    <Home
      locale={locale}
      teams={topTeams(jerseys, 10)}
      mostWanted={mostWanted}
      mostWantedSource={mostWantedSource}
      videoUrl={STORE.featuredFromVideo.videoUrl}
      reviews={reviews}
    />
  );
}
