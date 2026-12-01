// ─── Hebrew ⇄ English team / nation name dictionary ──────────────────────────
// Most of the catalog (jerseyniho-imported rows) has no English name at all —
// only a Hebrew team name. This dictionary lets the search index recognize an
// English query like "barcelona" against a Hebrew-only product, and vice
// versa. It intentionally covers only proper nouns (clubs & countries), not
// every descriptive word — that keeps it safe to match as a substring without
// accidentally catching unrelated text.
//
// Sorted longest-Hebrew-phrase-first isn't required by the data structure —
// the lookup in `search.ts` sorts at runtime — so entries can be added here in
// any order.
export const TEAM_DICTIONARY: ReadonlyArray<readonly [he: string, en: string]> = [
  // ── Clubs: England ──
  ['מנצ’סטר יונייטד', 'Manchester United'],
  ['מנצ\'סטר יונייטד', 'Manchester United'],
  ['מנצ’סטר סיטי', 'Manchester City'],
  ['מנצ\'סטר סיטי', 'Manchester City'],
  ['ארסנל', 'Arsenal'],
  ['ליברפול', 'Liverpool'],
  ['צ’לסי', 'Chelsea'],
  ['צ\'לסי', 'Chelsea'],
  ['טוטנהאם', 'Tottenham'],
  ['קריסטל פאלאס', 'Crystal Palace'],
  ['אסטון וילה', 'Aston Villa'],
  ['לידס יונייטד', 'Leeds United'],

  // ── Clubs: Spain ──
  ['ריאל מדריד', 'Real Madrid'],
  ['ברצלונה', 'Barcelona'],
  ['אתלטיקו מדריד', 'Atletico Madrid'],
  ['ויאריאל', 'Villarreal'],

  // ── Clubs: Italy ──
  ['מילאן', 'Milan'],
  ['אינטר מילאן', 'Inter Milan'],
  ['אינטר', 'Inter'],
  ['יובנטוס', 'Juventus'],
  ['נאפולי', 'Napoli'],
  ['רומא', 'Roma'],
  ['פיורנטינה', 'Fiorentina'],

  // ── Clubs: Germany ──
  ['באיירן מינכן', 'Bayern Munich'],
  ['דורטמונד', 'Dortmund'],
  ['בורוסיה דורטמונד', 'Borussia Dortmund'],
  ['באייר לברקוזן', 'Bayer Leverkusen'],

  // ── Clubs: France ──
  ['פריז סן ז’רמן', 'Paris Saint-Germain'],
  ['פריז סן ז\'רמן', 'Paris Saint-Germain'],
  ['מארסיי', 'Marseille'],
  ['ליון', 'Lyon'],

  // ── Clubs: Portugal / Netherlands / other Europe ──
  ['בנפיקה', 'Benfica'],
  ['ספורטינג ליסבון', 'Sporting Lisbon'],
  ['פורטו', 'Porto'],
  ['אייאקס', 'Ajax'],

  // ── Clubs: Americas ──
  ['בוקה ג’וניורס', 'Boca Juniors'],
  ['בוקה ג\'וניורס', 'Boca Juniors'],
  ['סנטוס', 'Santos'],
  ['אינטר מיאמי', 'Inter Miami'],
  ['פלמנגו', 'Flamengo'],
  ['בוטאפוגו', 'Botafogo'],
  ['פלומיננזה', 'Fluminense'],
  ['מונטריי', 'Monterrey'],

  // ── National teams ──
  ['ברזיל', 'Brazil'],
  ['ארגנטינה', 'Argentina'],
  ['צרפת', 'France'],
  ['גרמניה', 'Germany'],
  ['ספרד', 'Spain'],
  ['פורטוגל', 'Portugal'],
  ['אנגליה', 'England'],
  ['איטליה', 'Italy'],
  ['הולנד', 'Netherlands'],
  ['בלגיה', 'Belgium'],
  ['אורוגוואי', 'Uruguay'],
  ['אורגוואי', 'Uruguay'],
  ['מקסיקו', 'Mexico'],
  ['יפן', 'Japan'],
  ['מרוקו', 'Morocco'],
  ['קנדה', 'Canada'],
  ['ארצות הברית', 'United States'],
  ['פרגוואי', 'Paraguay'],
  ['חוף השנהב', 'Ivory Coast'],
  ['גאנה', 'Ghana'],
  ['אוסטרליה', 'Australia'],
  ['פרו', 'Peru'],
  ['נורווגיה', 'Norway'],
  ['שבדיה', 'Sweden'],
  ['סקוטלנד', 'Scotland'],
  ['דרום קוריאה', 'South Korea'],
  ['צ’ילה', 'Chile'],
  ['צ\'ילה', 'Chile'],
  ['קורסאו', 'Curacao'],
  ['ישראל', 'Israel'],
] as const;
