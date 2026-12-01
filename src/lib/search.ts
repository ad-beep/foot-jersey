// ─── Shared jersey search engine ─────────────────────────────────────────────
// Used by the header autocomplete (SearchBar), /discover and /search. A single
// implementation so all three surfaces agree on what "matches" means:
//   - every query token must match (AND), not any token (OR)
//   - EN ⇄ HE synonyms for type words, so "retro" matches "רטרו" and back
//   - a Hebrew-only team name (most of the catalog) is still found by an
//     English query via the team dictionary, and vice versa
//   - mystery boxes are hidden unless the query actually asks for them
//   - exact team-name matches are ranked first
import type { Jersey } from '@/types';
import { getJerseyName } from '@/lib/utils';
import { TEAM_DICTIONARY } from '@/data/team-dictionary';

// ─── Normalization ────────────────────────────────────────────────────────────

// Geresh/gershayim and straight/curly quote variants — "ג'וניורס" and
// "ג׳וניורס" (or "צה"ל" / "צה״ל") should tokenize identically regardless of
// which quote character the data happens to use.
const QUOTE_CHARS = /['’׳“”״"]/g;

export function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(QUOTE_CHARS, '')
    .replace(/_/g, ' ') // "world_cup" -> "world cup" so it tokenizes like the phrase
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): string[] {
  return normalizeSearchText(input).split(' ').filter(Boolean);
}

// ─── EN ⇄ HE type-word synonyms ───────────────────────────────────────────────

const SYNONYM_GROUPS: string[][] = [
  ['retro', 'רטרו'],
  ['home', 'בית'],
  ['away', 'חוץ'],
  ['third', 'שלישית'],
  ['fourth', 'רביעית'],
  ['final', 'גמר'],
  ['kids', 'kid', 'ילדים'],
  ['special', 'מיוחדת', 'מיוחד', 'ספיישל'],
  ['long', 'ארוך', 'ארוכה'],
  ['sleeve', 'שרוול'],
  ['world', 'מונדיאל'],
  ['cup', 'מונדיאל'],
  ['mystery', 'מיסטרי'],
];

// A word like "מונדיאל" belongs to both the "world" and "cup" groups, so each
// token maps to the UNION of every group it's a member of, not just one.
const SYNONYM_MAP = new Map<string, Set<string>>();
for (const group of SYNONYM_GROUPS) {
  for (const word of group) {
    const existing = SYNONYM_MAP.get(word) ?? new Set<string>();
    for (const member of group) existing.add(member);
    SYNONYM_MAP.set(word, existing);
  }
}

function synonymsOf(token: string): string[] {
  const group = SYNONYM_MAP.get(token);
  return group ? Array.from(group) : [token];
}

// ─── Team dictionary (proper nouns only — see src/data/team-dictionary.ts) ───

const NORMALIZED_TEAM_DICTIONARY = TEAM_DICTIONARY.map(([he, en]) => ({
  he: normalizeSearchText(he),
  en: normalizeSearchText(en),
})).filter((e) => e.he && e.en);

// ─── Season variants (so "24/25" matches a stored "2024/25") ────────────────

function seasonVariants(season: string): string[] {
  if (!season) return [];
  const parts = season.split('/');
  if (parts.length !== 2) return [season];
  const [p1, p2] = parts;
  const shortP1 = p1.length > 2 ? p1.slice(-2) : p1;
  return [season, `${shortP1}/${p2}`, p1, p2, shortP1].filter(Boolean);
}

// ─── Mystery-box opt-in ───────────────────────────────────────────────────────

const MYSTERY_QUERY_WORDS = new Set(['mystery', 'מיסטרי', 'הפתעה', 'box', 'קופסה', 'קופסת']);

function isMysteryQuery(queryTokens: string[]): boolean {
  return queryTokens.some((t) => MYSTERY_QUERY_WORDS.has(t));
}

// ─── Per-jersey index ─────────────────────────────────────────────────────────

/** Normalized, synonym- and team-dictionary-expanded token set for one jersey. */
export function buildJerseyIndex(jersey: Jersey): Set<string> {
  // Note: jersey.league is deliberately excluded — internal league slugs like
  // "rest_of_world" would otherwise leak the bare word "world" into every
  // jersey in that league, falsely matching a "world cup" search.
  const rawFields = [
    jersey.teamName,
    jersey.nameEn ?? '',
    getJerseyName(jersey, 'en'),
    getJerseyName(jersey, 'he'),
    jersey.season,
    jersey.type,
    jersey.category,
    jersey.internationalTeam ?? '',
    ...jersey.tags,
  ].join(' ');

  const normalizedRaw = normalizeSearchText(rawFields);
  const tokens = new Set(tokenize(rawFields));

  // Expand type-word synonyms both ways (adds the HE word when EN is present, and back).
  for (const t of Array.from(tokens)) {
    for (const syn of synonymsOf(t)) tokens.add(syn);
  }

  // Team dictionary: whichever language appears in the raw text, add every
  // token from the OTHER language so a query in either language finds it.
  for (const { he, en } of NORMALIZED_TEAM_DICTIONARY) {
    if (normalizedRaw.includes(he)) {
      for (const t of en.split(' ')) tokens.add(t);
    }
    if (normalizedRaw.includes(en)) {
      for (const t of he.split(' ')) tokens.add(t);
    }
  }

  // Season short/long form variants.
  for (const v of seasonVariants(jersey.season)) {
    const normalized = normalizeSearchText(v);
    if (normalized) tokens.add(normalized);
  }

  return tokens;
}

function tokenMatchesIndex(index: Set<string>, token: string): boolean {
  return synonymsOf(token).some((candidate) => index.has(candidate));
}

export interface IndexedJersey {
  jersey: Jersey;
  index: Set<string>;
}

export function buildSearchIndex(jerseys: Jersey[]): IndexedJersey[] {
  return jerseys.map((jersey) => ({ jersey, index: buildJerseyIndex(jersey) }));
}

/** True when EVERY query token matches the jersey's index (AND, not OR). */
export function indexedJerseyMatchesTokens(entry: IndexedJersey, queryTokens: string[]): boolean {
  return queryTokens.length > 0 && queryTokens.every((t) => tokenMatchesIndex(entry.index, t));
}

/** Convenience single-jersey check (builds a throwaway index — prefer buildSearchIndex for collections). */
export function jerseyMatchesQuery(jersey: Jersey, query: string): boolean {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return false;
  if (jersey.type === 'mystery' && !isMysteryQuery(queryTokens)) return false;
  return indexedJerseyMatchesTokens({ jersey, index: buildJerseyIndex(jersey) }, queryTokens);
}

function isExactTeamMatch(jersey: Jersey, normalizedQuery: string): boolean {
  const names = [jersey.teamName, jersey.nameEn ?? '', getJerseyName(jersey, 'en'), getJerseyName(jersey, 'he')];
  return names.some((n) => normalizeSearchText(n) === normalizedQuery);
}

export interface SearchOptions {
  /** Reuse a pre-built index across calls/renders instead of rebuilding it from `jerseys`. */
  index?: IndexedJersey[];
}

/**
 * The shared search used by the header autocomplete, /discover and /search.
 * `jerseys` may already be pre-filtered (e.g. by league/collection) — the
 * search only narrows further and never widens back to the full catalog.
 */
export function searchJerseys(jerseys: Jersey[], query: string, options: SearchOptions = {}): Jersey[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return [];

  const wantsMystery = isMysteryQuery(queryTokens);
  const allowedIds = wantsMystery ? null : new Set(jerseys.filter((j) => j.type !== 'mystery').map((j) => j.id));

  const entries = (options.index ?? buildSearchIndex(jerseys)).filter(
    (entry) => allowedIds === null || allowedIds.has(entry.jersey.id),
  );

  const matches = entries.filter((entry) => indexedJerseyMatchesTokens(entry, queryTokens));

  return matches
    .map((entry) => ({ jersey: entry.jersey, exact: isExactTeamMatch(entry.jersey, normalizedQuery) }))
    .sort((a, b) => Number(b.exact) - Number(a.exact))
    .map((r) => r.jersey);
}

export { tokenize as tokenizeQuery };
