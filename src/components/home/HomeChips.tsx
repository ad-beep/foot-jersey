import { ChipLink } from '@/components/listing/Chip';
import { CATEGORIES } from '@/lib/constants';

export interface TeamChip { he: string; en: string; count: number }

export function HomeChips({ locale, teams }: { locale: 'he' | 'en'; teams: TeamChip[] }) {
  const isHe = locale === 'he';
  const p = (path: string) => `/${locale}${path}`;
  const extra = [
    { he: 'רטרו', en: 'Retro', href: p('/category/retro') },
    { he: 'ילדים', en: 'Kids', href: p('/category/kids') },
    { he: 'מונדיאל 2026', en: 'World Cup 2026', href: p('/category/world-cup-2026') },
    { he: 'קופסת הפתעה', en: 'Mystery box', href: p('/mystery-box') },
  ];

  return (
    <section className="max-w-[1280px] mx-auto px-4 md:px-6 pt-6" aria-labelledby="chips-heading">
      <h2 id="chips-heading" className="t-h2 text-text mb-2">{isHe ? 'ליגות ונבחרות' : 'Leagues and nations'}</h2>
      <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap">
        {teams.map((t) => {
          const label = isHe ? t.he : t.en;
          return (
            <ChipLink key={t.en} href={p(`/discover?q=${encodeURIComponent(label)}`)}>
              <bdi>{label}</bdi>
            </ChipLink>
          );
        })}
        {CATEGORIES.map((c) => (
          <ChipLink key={c.slug} href={p(`/category/${c.slug}`)}>
            <bdi>{isHe ? c.labelHe : c.labelEn}</bdi>
          </ChipLink>
        ))}
        {extra.map((x) => (
          <ChipLink key={x.href} href={x.href}>
            {isHe ? x.he : x.en}
          </ChipLink>
        ))}
      </div>
    </section>
  );
}
