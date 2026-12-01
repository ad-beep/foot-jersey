import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchJerseys } from '@/lib/google-sheets';
import { CATEGORIES, SITE_URL } from '@/lib/constants';
import { getImageUrl } from '@/lib/utils';
import { productSchema, breadcrumbSchema } from '@/lib/schema';
import { getKitInfo, kitLabel } from '@/lib/kit-line';
import { MYSTERY_ACCENT } from '@/lib/mystery-jerseys';
import type { Jersey } from '@/types';
import { ProductPageClient } from './client';

export const revalidate = 300;

const LEAGUE_EN: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.labelEn]));
const LEAGUE_HE: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.labelHe]));

/** "{title} {season} {kit}" with no brand (the layout template adds it). */
function pageTitle(j: Jersey, locale: 'he' | 'en'): string {
  if (j.type === 'mystery') {
    const m = MYSTERY_ACCENT[j.id];
    return (locale === 'he' ? m?.labelHe : m?.labelEn) ?? getKitInfo(j, locale).title;
  }
  const info = getKitInfo(j, locale);
  return [info.title, info.season, info.kit ? kitLabel(info.kit, locale) : null].filter(Boolean).join(' ');
}

export async function generateMetadata({ params }: { params: { locale: string; id: string } }): Promise<Metadata> {
  const jerseys = await fetchJerseys();
  const jersey = jerseys.find((j) => j.id === params.id) ?? null;
  if (!jersey) return { title: params.locale === 'he' ? 'לא נמצא' : 'Not found' };

  const locale = params.locale === 'he' ? 'he' : 'en';
  const isHe = locale === 'he';
  const title = pageTitle(jersey, locale);
  const league = (isHe ? LEAGUE_HE : LEAGUE_EN)[jersey.league] ?? '';
  const description = isHe
    ? `${title}${league ? `, ${league}` : ''}. רפליקה בגרסת אוהד, ₪${jersey.price}. שם ומספר ב-₪10. מיוצרת בהזמנה, מגיעה תוך 2–3 שבועות.`
    : `${title}${league ? `, ${league}` : ''}. Fan-version replica, ₪${jersey.price}. Name and number for ₪10. Made to order, arrives in 2–3 weeks.`;
  const imageUrl = jersey.imageUrl ? `${SITE_URL}${getImageUrl(jersey.imageUrl)}` : `${SITE_URL}/opengraph-image`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: imageUrl, width: 800, height: 800, alt: title }],
      url: `${SITE_URL}/${params.locale}/product/${params.id}`,
      type: 'website' as const,
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
    alternates: {
      canonical: `${SITE_URL}/${params.locale}/product/${params.id}`,
      languages: { en: `${SITE_URL}/en/product/${params.id}`, he: `${SITE_URL}/he/product/${params.id}` },
    },
  };
}

export default async function ProductPage({ params }: { params: { locale: string; id: string } }) {
  const allJerseys = await fetchJerseys();
  const jersey = allJerseys.find((j) => j.id === params.id) ?? null;
  if (!jersey) notFound();

  const locale = params.locale === 'he' ? 'he' : 'en';
  const productUrl = `${SITE_URL}/${params.locale}/product/${params.id}`;
  const enTitle = pageTitle(jersey, 'en');
  const leagueEn = LEAGUE_EN[jersey.league] || jersey.league;

  // No aggregateRating: it is only allowed once real, verified reviews exist.
  const structuredData = productSchema({
    id: jersey.id,
    name: pageTitle(jersey, locale),
    description: `${enTitle}. Fan-version replica (not official club merchandise) from ${leagueEn}. Made to order and shipped to Israel.`,
    imageUrl: `${SITE_URL}${getImageUrl(jersey.imageUrl)}`,
    additionalImages: jersey.additionalImages?.map((u) => `${SITE_URL}${getImageUrl(u)}`),
    price: jersey.price,
    sku: jersey.id,
    inStock: jersey.availableSizes?.length > 0,
    league: leagueEn,
    type: jersey.type,
    season: jersey.season,
    url: productUrl,
  });

  const breadcrumbs = breadcrumbSchema([
    { name: locale === 'he' ? 'בית' : 'Home', href: `${SITE_URL}/${params.locale}` },
    { name: (locale === 'he' ? LEAGUE_HE : LEAGUE_EN)[jersey.league] || jersey.league, href: `${SITE_URL}/${params.locale}/category/${jersey.league}` },
    { name: pageTitle(jersey, locale), href: productUrl },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
      <ProductPageClient productId={params.id} initialJersey={jersey} initialJerseys={allJerseys} />
    </>
  );
}
