import { describe, expect, it } from 'vitest';
import type { Jersey } from '@/types';
import { applyFacets, buildFacetDefs, deriveAll, emptyFilters, facetCounts, seasonStart, sortJerseys } from './filters';

const j = (p: Partial<Jersey>): Jersey => ({
  id: Math.random().toString(36).slice(2), teamName: 'ברצלונה בית 25/26', league: 'spain', season: '2025/26', type: 'regular',
  category: '', imageUrl: '', additionalImages: [], isWorldCup: false, internationalTeam: '', availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
  tags: [], isLongSleeve: false, createdAt: '2026-01-01', price: 100, slug: 'x', ...p,
});

const data = [
  j({ id: 'a', teamName: 'ברצלונה בית 25/26', season: '2025/26', createdAt: '2026-03-01' }),
  j({ id: 'b', teamName: 'ארסנל חוץ 24/25', league: 'england', season: '2024/25', createdAt: '2026-02-01' }),
  j({ id: 'c', teamName: 'ליברפול בית 04/05', league: 'england', season: '2004/05', type: 'retro', price: 110, createdAt: '2026-01-01' }),
  j({ id: 'd', teamName: 'ארגנטינה חוץ 2026', league: 'national_teams', season: '2026', type: 'world_cup', availableSizes: ['M', 'L'] }),
];

describe('listing filters', () => {
  const derived = deriveAll(data);
  const defs = buildFacetDefs(data, derived);

  it('builds season buckets from the data, newest first, with an "older" bucket', () => {
    expect(seasonStart('2026')).toBe(2025);
    expect(defs.season.map((o) => o.id)).toEqual(['2025', '2024', '2004']);
  });

  it('builds price options from the actual prices', () => {
    expect(defs.price.map((o) => o.id)).toEqual(['100', '110']);
  });

  it('applies multi-select facets (OR within, AND across)', () => {
    const f = { ...emptyFilters(), kit: ['home'], leagues: ['spain', 'england'] };
    expect(applyFacets(data, f, derived, defs).map((x) => x.id).sort()).toEqual(['a', 'c']);
  });

  it('counts each option against the other active facets', () => {
    const f = { ...emptyFilters(), kit: ['away'] };
    const c = facetCounts(data, f, derived, defs);
    expect(c.leagues.england).toBe(1);
    expect(c.leagues.national_teams).toBe(1);
    expect(c.kit.home).toBe(2); // kit counts ignore the kit selection itself
  });

  it('sorts newest first and pins mystery boxes when asked', () => {
    const withMystery = [...data, j({ id: 'm', type: 'mystery', createdAt: '2020-01-01' })];
    expect(sortJerseys(withMystery, 'newest', { pinMystery: true })[0].id).toBe('m');
    expect(sortJerseys(data, 'newest')[0].id).toBe('a');
    expect(sortJerseys(data, 'price-desc')[0].id).toBe('c');
  });
});
