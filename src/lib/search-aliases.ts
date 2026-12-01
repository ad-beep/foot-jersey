// Common nicknames → names the P0 search already understands. Applied above
// `searchJerseys` (src/lib/search.ts stays untouched). Keys are lower-case.
export const SEARCH_ALIASES: Record<string, string> = {
  barca: 'Barcelona',
  'barça': 'Barcelona',
  barsa: 'Barcelona',
  'בארסה': 'ברצלונה',
  'ברסה': 'ברצלונה',
  'man utd': 'Manchester United',
  'man united': 'Manchester United',
  'man city': 'Manchester City',
  psg: 'Paris Saint-Germain',
  juve: 'Juventus',
  spurs: 'Tottenham',
  bvb: 'Dortmund',
  atleti: 'Atletico Madrid',
  'מנצסטר': "מנצ'סטר",
};

// Ambiguous short names: only expanded when they are the whole query
// ("real betis" must stay "real betis").
const WHOLE_QUERY_ALIASES: Record<string, string> = {
  real: 'Real Madrid',
  'ריאל': 'ריאל מדריד',
  bayern: 'Bayern Munich',
  man: 'Manchester',
};

const escapeRe = (s: string) => s.replace(/[.*+?^$|()[\]{}\\]/g, '\\$&');

/** Replace any alias phrase in the query (whole words only). */
export function expandAliases(query: string): string {
  const whole = query.trim().toLowerCase();
  if (WHOLE_QUERY_ALIASES[whole]) return WHOLE_QUERY_ALIASES[whole];
  let q = ` ${whole} `;
  const keys = Object.keys(SEARCH_ALIASES).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const re = new RegExp('(\\s)' + escapeRe(k) + '(?=\\s)', 'g');
    q = q.replace(re, (_, pre) => `${pre}${SEARCH_ALIASES[k]}`);
  }
  return q.trim();
}
