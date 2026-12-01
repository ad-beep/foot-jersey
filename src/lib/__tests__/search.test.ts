import { describe, expect, it } from 'vitest';
import { searchJerseys } from '@/lib/search';
import type { Jersey } from '@/types';

function makeJersey(overrides: Partial<Jersey> & { id: string; teamName: string }): Jersey {
  return {
    nameEn: undefined,
    league: 'spain',
    season: '2024/25',
    type: 'regular',
    category: 'regular',
    imageUrl: '',
    additionalImages: [],
    isWorldCup: false,
    internationalTeam: '',
    availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: [],
    isLongSleeve: false,
    createdAt: '2026-01-01T00:00:00Z',
    price: 100,
    slug: overrides.id,
    ...overrides,
  };
}

// Mirrors the live-data bug: Hebrew-only retro jerseys with no English name,
// where a naive "any word matches" search returned every retro jersey for a
// query like "barcelona retro" just because they all contain "retro".
const barcelonaRetro1 = makeJersey({
  id: 'barca-96-97',
  teamName: 'ברצלונה חוץ 96/97',
  league: 'spain',
  season: '1996/97',
  type: 'retro',
  category: 'retro',
  tags: ['ברצלונה', 'חולצות כדורגל רטרו', 'רטרו'],
});
const barcelonaRetro2 = makeJersey({
  id: 'barca-99-00',
  teamName: 'ברצלונה בית 99/00',
  league: 'spain',
  season: '1999/00',
  type: 'retro',
  category: 'retro',
  tags: ['ברצלונה', 'רטרו'],
});
const milanRetro = makeJersey({
  id: 'milan-06-07',
  teamName: 'מילאן בית 06/07',
  league: 'italy',
  season: '2006/07',
  type: 'retro',
  category: 'retro',
  tags: ['מילאן', 'רטרו'],
});
const manUtdRetro = makeJersey({
  id: 'manutd-07-08',
  teamName: 'מנצ\'סטר יונייטד בית 07/08',
  league: 'england',
  season: '2007/08',
  type: 'retro',
  category: 'retro',
  tags: ['מנצ\'סטר יונייטד', 'רטרו'],
});
const santosRetro = makeJersey({
  id: 'santos-retro',
  teamName: 'סנטוס רטרו',
  league: 'rest_of_world',
  season: '1994',
  type: 'retro',
  category: 'retro',
  tags: ['סנטוס', 'רטרו'],
});

const realMadridAway2425 = makeJersey({
  id: 'rm-away-24-25',
  teamName: 'ריאל מדריד חוץ 24/25',
  league: 'spain',
  season: '2024/25',
  type: 'regular',
  category: 'regular',
  tags: ['ריאל מדריד'],
});
const realMadridHome2425 = makeJersey({
  id: 'rm-home-24-25',
  teamName: 'ריאל מדריד בית 24/25',
  league: 'spain',
  season: '2024/25',
  type: 'regular',
  category: 'regular',
  tags: ['ריאל מדריד'],
});
const realMadridAway2324 = makeJersey({
  id: 'rm-away-23-24',
  teamName: 'ריאל מדריד חוץ 23/24',
  league: 'spain',
  season: '2023/24',
  type: 'regular',
  category: 'regular',
  tags: ['ריאל מדריד'],
});

const arsenalHome = makeJersey({
  id: 'arsenal-home',
  teamName: 'ארסנל בית',
  league: 'england',
  season: '2025/26',
  type: 'regular',
  category: 'regular',
  tags: ['ארסנל'],
});
const arsenalAway = makeJersey({
  id: 'arsenal-away',
  teamName: 'ארסנל חוץ',
  league: 'england',
  season: '2025/26',
  type: 'regular',
  category: 'regular',
  tags: ['ארסנל'],
});

const mysteryBox = makeJersey({
  id: 'mystery-1',
  teamName: 'קופסת הפתעה רטרו',
  league: 'rest_of_world',
  type: 'mystery',
  category: 'mystery',
  tags: ['מיסטרי'],
});

const bokaJuniorsCurly = makeJersey({
  id: 'boca-curly-quote',
  teamName: 'בוקה ג’וניורס בית',
  tags: ['בוקה ג’וניורס'],
});

const ALL_JERSEYS: Jersey[] = [
  barcelonaRetro1,
  barcelonaRetro2,
  milanRetro,
  manUtdRetro,
  santosRetro,
  realMadridAway2425,
  realMadridHome2425,
  realMadridAway2324,
  arsenalHome,
  arsenalAway,
  mysteryBox,
  bokaJuniorsCurly,
];

function ids(jerseys: Jersey[]): string[] {
  return jerseys.map((j) => j.id).sort();
}

describe('searchJerseys', () => {
  it('"barcelona retro" matches only the Barcelona retro jerseys, not every retro jersey', () => {
    const result = searchJerseys(ALL_JERSEYS, 'barcelona retro');
    expect(ids(result)).toEqual(ids([barcelonaRetro1, barcelonaRetro2]));
  });

  it('"ברצלונה רטרו" (Hebrew) matches the same Barcelona retro jerseys', () => {
    const result = searchJerseys(ALL_JERSEYS, 'ברצלונה רטרו');
    expect(ids(result)).toEqual(ids([barcelonaRetro1, barcelonaRetro2]));
  });

  it('does not match unrelated retro jerseys just because they share the word "retro"', () => {
    const result = searchJerseys(ALL_JERSEYS, 'barcelona retro');
    expect(result.find((j) => j.id === 'milan-06-07')).toBeUndefined();
    expect(result.find((j) => j.id === 'manutd-07-08')).toBeUndefined();
    expect(result.find((j) => j.id === 'santos-retro')).toBeUndefined();
  });

  it('"real madrid away 24/25" matches only that exact team/variant/season', () => {
    const result = searchJerseys(ALL_JERSEYS, 'real madrid away 24/25');
    expect(ids(result)).toEqual(['rm-away-24-25']);
  });

  it('"ארסנל בית" matches only Arsenal home, not Arsenal away', () => {
    const result = searchJerseys(ALL_JERSEYS, 'ארסנל בית');
    expect(ids(result)).toEqual(['arsenal-home']);
  });

  it('every query token must match (AND) — a team name alone does not pull in every variant', () => {
    const result = searchJerseys([realMadridAway2425, realMadridHome2425], 'real madrid away');
    expect(ids(result)).toEqual(['rm-away-24-25']);
  });

  it('excludes mystery boxes by default', () => {
    const result = searchJerseys(ALL_JERSEYS, 'retro');
    expect(result.some((j) => j.type === 'mystery')).toBe(false);
  });

  it('includes mystery boxes when the query asks for them', () => {
    const result = searchJerseys(ALL_JERSEYS, 'מיסטרי');
    expect(ids(result)).toEqual(['mystery-1']);
  });

  it('treats different geresh/quote characters as equivalent', () => {
    const withStraightQuote = searchJerseys(ALL_JERSEYS, "בוקה ג'וניורס");
    const withCurlyQuote = searchJerseys(ALL_JERSEYS, 'בוקה ג’וניורס');
    expect(ids(withStraightQuote)).toEqual(['boca-curly-quote']);
    expect(ids(withCurlyQuote)).toEqual(['boca-curly-quote']);
  });

  it('ranks an exact team-name match first', () => {
    const exactNameJersey = makeJersey({ id: 'exact', teamName: 'ארסנל' });
    const partial = makeJersey({ id: 'partial', teamName: 'ארסנל בית מיוחד' });
    const result = searchJerseys([partial, exactNameJersey], 'ארסנל');
    expect(result[0].id).toBe('exact');
  });

  it('returns nothing for an empty query', () => {
    expect(searchJerseys(ALL_JERSEYS, '')).toEqual([]);
    expect(searchJerseys(ALL_JERSEYS, '   ')).toEqual([]);
  });

  it('does not treat the "rest_of_world" league slug as matching a "world cup" search', () => {
    // Regression: jersey.league was briefly indexed verbatim, so the
    // "rest_of_world" slug leaked the literal word "world" into every such
    // jersey's index, making it falsely match a "world"/"world cup" query.
    const nonWorldCupInRestOfWorld = makeJersey({
      id: 'santos-regular',
      teamName: 'סנטוס בית',
      league: 'rest_of_world',
      type: 'retro',
      category: 'retro',
      tags: ['רטרו'],
    });
    const result = searchJerseys([nonWorldCupInRestOfWorld], 'world cup');
    expect(result).toEqual([]);
  });
});
