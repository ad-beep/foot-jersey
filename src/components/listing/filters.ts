// Pure listing logic shared by /discover and /category/[slug].
import { CATEGORIES, SPECIAL_SECTIONS, ALL_SIZES, KIDS_SIZES } from '@/lib/constants';
import { getKitInfo, type Kit } from '@/lib/kit-line';
import type { Jersey, JerseyType } from '@/types';

export const PAGE_SIZE = 24;

const EXCLUSIVE_TYPES: JerseyType[] = ['kids', 'drip', 'other_products'];

export const CATEGORY_NAMES: Record<string, { en: string; he: string }> = {
  ...Object.fromEntries(CATEGORIES.map((c) => [c.slug, { en: c.labelEn, he: c.labelHe }])),
  ...Object.fromEntries(SPECIAL_SECTIONS.map((s) => [s.slug, { en: s.labelEn, he: s.labelHe }])),
};

export function sizesOf(j: Jersey): string[] {
  if (j.type === 'kids') return [...KIDS_SIZES];
  return j.availableSizes.length ? j.availableSizes : [...ALL_SIZES];
}

export function collectionMatchesJersey(colId: string, j: Jersey): boolean {
  switch (colId) {
    case 'retro': return j.type === 'retro';
    case 'season-2526': return j.type === 'regular' && j.season.includes('25/26');
    case 'special': return j.type === 'special';
    case 'stussy-edition': return j.type === 'stussy' || j.tags.some((t) => t.toLowerCase().includes('stussy'));
    case 'world-cup': return j.type === 'world_cup';
    case 'kids': return j.type === 'kids';
    case 'long-sleeve': return j.isLongSleeve || j.tags.some((t) => t.includes('ארוך') || t === 'long_sleeve');
    case 'drip': return j.type === 'drip';
    case 'other-products': return j.type === 'other_products';
    default: return false;
  }
}

export function filterByCategory(jerseys: Jersey[], slug: string): Jersey[] {
  if (slug === 'mystery-box') return jerseys.filter((j) => j.type === 'mystery');
  const cat = CATEGORIES.find((c) => c.slug === slug);
  if (cat) return jerseys.filter((j) => j.league === cat.slug && !EXCLUSIVE_TYPES.includes(j.type));
  const section = SPECIAL_SECTIONS.find((s) => s.slug === slug);
  if (!section) return [];
  let rest: Jersey[] = [];
  switch (section.filterMode) {
    case 'type':
      rest = slug === 'other-products'
        ? jerseys.filter((j) => j.type === 'other_products')
        : jerseys.filter((j) => j.type === section.typeMatch);
      break;
    case 'tag':
      if (slug === 'stussy-edition') rest = jerseys.filter((j) => collectionMatchesJersey('stussy-edition', j));
      else if (slug === 'long-sleeve') rest = jerseys.filter((j) => collectionMatchesJersey('long-sleeve', j));
      else if (section.tagMatch) rest = jerseys.filter((j) => j.tags.some((t) => t.includes(section.tagMatch!)));
      break;
    case 'season':
      rest = jerseys.filter((j) => j.type === 'regular' && j.season.includes('25/26'));
      break;
  }
  const mystery = jerseys.filter((j) => j.type === 'mystery' && j.tags.includes(`for:${slug}`));
  return [...mystery, ...rest.filter((j) => j.type !== 'mystery')];
}

// ── Facets ────────────────────────────────────────────────────────────────
export type FacetKey = 'sizes' | 'leagues' | 'kit' | 'collections' | 'season' | 'price';
export type FilterState = Record<FacetKey, string[]>;
export const FACET_KEYS: FacetKey[] = ['sizes', 'leagues', 'kit', 'collections', 'season', 'price'];
export const emptyFilters = (): FilterState => ({ sizes: [], leagues: [], kit: [], collections: [], season: [], price: [] });

export interface FacetOption { id: string; he: string; en: string }

const KIT_OPTIONS: FacetOption[] = [
  { id: 'home', he: 'בית', en: 'Home' },
  { id: 'away', he: 'חוץ', en: 'Away' },
  { id: 'third', he: 'שלישית', en: 'Third' },
  { id: 'fourth', he: 'רביעית', en: 'Fourth' },
  { id: 'gk', he: 'שוער', en: 'Goalkeeper' },
];

export const COLLECTION_OPTIONS: FacetOption[] = [
  { id: 'retro', he: 'רטרו', en: 'Retro' },
  { id: 'kids', he: 'ילדים', en: 'Kids' },
  { id: 'world-cup', he: 'מונדיאל', en: 'World Cup' },
  { id: 'long-sleeve', he: 'שרוול ארוך', en: 'Long sleeve' },
  { id: 'special', he: 'מהדורה מיוחדת', en: 'Special edition' },
  { id: 'other-products', he: 'מוצרים נוספים', en: 'Other products' },
];

export const LEAGUE_OPTIONS: FacetOption[] = CATEGORIES.map((c) => ({ id: c.slug, he: c.labelHe, en: c.labelEn }));

/** Start year of a season: "2025/26" → 2025; a bare tournament year "2026" → 2025 (its season). */
export function seasonStart(season: string): number | null {
  const m = season.match(/^(\d{4})(\/\d{2,4})?$/);
  if (!m) return null;
  const y = Number(m[1]);
  return m[2] ? y : y - 1;
}

/** Per-jersey derived values, computed once per catalogue. */
export interface Derived { kit: Kit | null; seasonStart: number | null; sizes: string[] }
export function deriveAll(jerseys: Jersey[]): Map<string, Derived> {
  const m = new Map<string, Derived>();
  for (const j of jerseys) {
    const info = getKitInfo(j, 'he');
    m.set(j.id, { kit: info.kit, seasonStart: info.season ? seasonStart(info.season) : null, sizes: sizesOf(j) });
  }
  return m;
}

export interface FacetDefs {
  sizes: FacetOption[];
  leagues: FacetOption[];
  kit: FacetOption[];
  collections: FacetOption[];
  season: FacetOption[];
  price: FacetOption[];
}

/** Options built from the actual catalogue (seasons and prices are data-driven). */
export function buildFacetDefs(jerseys: Jersey[], derived: Map<string, Derived>): FacetDefs {
  const present = new Set<string>();
  jerseys.forEach((j) => derived.get(j.id)?.sizes.forEach((s) => present.add(s)));
  const sizes = [...ALL_SIZES, ...KIDS_SIZES].filter((s) => present.has(s)).map((s) => ({ id: s, he: s, en: s }));

  const starts = Array.from(new Set(jerseys.map((j) => derived.get(j.id)?.seasonStart).filter((y): y is number => y != null)))
    .sort((a, b) => b - a);
  const recent = starts.slice(0, 3);
  const season: FacetOption[] = recent.map((y) => {
    const label = `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
    return { id: String(y), he: label, en: label };
  });
  if (starts.length > recent.length) season.push({ id: 'older', he: 'עונות קודמות', en: 'Older' });

  const prices = Array.from(new Set(jerseys.map((j) => j.price))).sort((a, b) => a - b);
  const price = prices.map((p) => ({ id: String(p), he: `₪${p}`, en: `₪${p}` }));

  return { sizes, leagues: LEAGUE_OPTIONS, kit: KIT_OPTIONS, collections: COLLECTION_OPTIONS, season, price };
}

export function matchesFacet(key: FacetKey, selected: string[], j: Jersey, d: Derived | undefined, defs: FacetDefs): boolean {
  if (!selected.length) return true;
  switch (key) {
    case 'sizes': return !!d && selected.some((s) => d.sizes.includes(s));
    case 'leagues': return selected.includes(j.league);
    case 'kit': return !!d?.kit && selected.includes(d.kit);
    case 'collections': return selected.some((c) => collectionMatchesJersey(c, j));
    case 'season': {
      if (!d || d.seasonStart == null) return false;
      const recent = defs.season.filter((o) => o.id !== 'older').map((o) => Number(o.id));
      return selected.some((s) => (s === 'older' ? d.seasonStart! < Math.min(...recent) : Number(s) === d.seasonStart));
    }
    case 'price': return selected.includes(String(j.price));
  }
}

export function applyFacets(pool: Jersey[], f: FilterState, derived: Map<string, Derived>, defs: FacetDefs, except?: FacetKey): Jersey[] {
  return pool.filter((j) => FACET_KEYS.every((k) => k === except || matchesFacet(k, f[k], j, derived.get(j.id), defs)));
}

/** Count per option, computed against every OTHER active facet. */
export function facetCounts(pool: Jersey[], f: FilterState, derived: Map<string, Derived>, defs: FacetDefs): Record<FacetKey, Record<string, number>> {
  const out = {} as Record<FacetKey, Record<string, number>>;
  for (const k of FACET_KEYS) {
    const base = applyFacets(pool, f, derived, defs, k);
    const counts: Record<string, number> = {};
    for (const o of defs[k]) counts[o.id] = base.filter((j) => matchesFacet(k, [o.id], j, derived.get(j.id), defs)).length;
    out[k] = counts;
  }
  return out;
}

export type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'best';

export function sortJerseys(list: Jersey[], sort: SortKey, opts: { pinMystery?: boolean; bestIds?: string[] } = {}): Jersey[] {
  const time = (j: Jersey) => new Date(j.createdAt).getTime() || 0;
  const arr = [...list];
  switch (sort) {
    case 'price-asc': arr.sort((a, b) => a.price - b.price || time(b) - time(a)); break;
    case 'price-desc': arr.sort((a, b) => b.price - a.price || time(b) - time(a)); break;
    case 'best': {
      const rank = new Map((opts.bestIds ?? []).map((id, i) => [id, i]));
      arr.sort((a, b) => (rank.get(a.id) ?? 1e9) - (rank.get(b.id) ?? 1e9) || time(b) - time(a));
      break;
    }
    default: arr.sort((a, b) => time(b) - time(a));
  }
  if (!opts.pinMystery) return arr;
  return [...arr.filter((j) => j.type === 'mystery'), ...arr.filter((j) => j.type !== 'mystery')];
}
