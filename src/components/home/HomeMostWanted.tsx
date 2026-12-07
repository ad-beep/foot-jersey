import Link from 'next/link';
import { ProductCard } from '@/components/product/ProductCard';
import { MostWantedRing } from '@/components/home/MostWantedRing';
import type { Jersey } from '@/types';

export type MostWantedSource = 'video' | 'best' | 'new';

const HEADINGS: Record<MostWantedSource, { he: string; en: string }> = {
  video: { he: 'מהסרטון האחרון שלנו', en: 'From our latest video' },
  best: { he: 'הכי מבוקשות', en: 'Most wanted' },
  new: { he: 'נוספו לאחרונה', en: 'Just added' },
};

interface Props {
  locale: 'he' | 'en';
  jerseys: Jersey[];
  source: MostWantedSource;
  videoUrl?: string | null;
}

// The heading always says where the shirts come from: the latest promoted
// video, real best sellers, or simply the newest.
export function HomeMostWanted({ locale, jerseys, source, videoUrl }: Props) {
  if (jerseys.length === 0) return null;
  const isHe = locale === 'he';

  return (
    <section className="pt-12 md:pt-16 overflow-hidden" aria-labelledby="mw-heading">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex items-baseline justify-between gap-4">
        <h2 id="mw-heading" className="t-h1 text-text">{HEADINGS[source][isHe ? 'he' : 'en']}</h2>
        {source === 'video' && videoUrl ? (
          <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="t-meta text-text underline underline-offset-4 hover:no-underline">
            {isHe ? 'לסרטון ב-TikTok' : 'Watch on TikTok'}
          </a>
        ) : (
          <Link href={`/${locale}/discover`} className="t-meta text-text underline underline-offset-4 hover:no-underline">
            {isHe ? 'לכל החולצות' : 'All shirts'}
          </Link>
        )}
      </div>
      <MostWantedRing isHe={isHe} cards={jerseys.map((j, i) => <ProductCard key={j.id} jersey={j} priority={i === 0} imageSizes="(max-width: 640px) 68vw, 320px" />)} />
    </section>
  );
}
