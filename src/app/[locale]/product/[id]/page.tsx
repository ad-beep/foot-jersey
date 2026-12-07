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
    ? `${title}${league ? `, ${league}` : ''}. ₪${jersey.price}. שם ומספר ב-₪10. מיוצרת בהזמנה, מגיעה תוך 2–4 שבועות.`
    : `${title}${league ? `, ${league}` : ''}. ₪${jersey.price}. Name and number for ₪10. Made to order, arrives in 2–4 weeks.`;
  const imageUrl = jersey.imageUrl ? absoluteImage(jersey.imageUrl) : `${SITE_URL}/opengraph-image`;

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

// Product images are already full URLs (image CDN); only site-relative paths get the domain.
function absoluteImage(url: string): string {
  const u = getImageUrl(url);
  return u.startsWith('http') ? u : `${SITE_URL}${u}`;
}

// Shortlist for "More from {league}" (the browser ranks it by what this shopper
// viewed). Sending all ~850 products made every product page ~700 KB.
function recommendationPool(all: Jersey[], current: Jersey): Jersey[] {
  const others = all.filter((j) => j.id !== current.id && j.type !== 'mystery');
  const same = others.filter((j) => j.league === current.league);
  const pool = same.length >= 4 ? same : [...same, ...others.filter((j) => j.type === current.type && j.league !== current.league)];
  return pool.slice(0, 24);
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
    description: `${enTitle}. Football shirt from ${leagueEn}. Made to order and shipped to Israel.`,
    imageUrl: absoluteImage(jersey.imageUrl),
    additionalImages: jersey.additionalImages?.map((u) => absoluteImage(u)),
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
      <ProductPageClient productId={params.id} initialJersey={jersey} initialJerseys={[jersey, ...recommendationPool(allJerseys, jersey)]} />
    </>
  );
}
