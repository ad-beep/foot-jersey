// Display names per locale. `getJerseyName` (used by P0 search) stays untouched;
// this layers a word-level glossary on top for the ~98% of products that have
// no English name. If any Hebrew is left after translation we return the
// original Hebrew rather than a half-translated string.
import type { Jersey } from '@/types';
import { getJerseyName } from '@/lib/utils';
import { TEAM_DICTIONARY } from '@/data/team-dictionary';

const HEBREW = /[֐-׿]/;
const SEP = `[\\s\\-–,()\\/"]`;

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

const normApos = (s: string) => s.replace(/[’‘`]/g, "'").replace(/[“”״]/g, '"');

// Descriptive words that appear in catalogue names (kit type, colours, product kind).
const KIT_GLOSSARY: ReadonlyArray<readonly [string, string]> = [
  ['גרסת שחקן', 'Player Version'],
  ['חליפת אימון', 'Tracksuit'],
  ['חולצת אימון', 'Training Top'],
  ['חולצת משחק', 'Match Shirt'],
  ['חליפת ילדים', 'Kids Kit'],
  ['תלבושת תינוק', 'Baby Kit'],
  ['סט ילדים', 'Kids Set'],
  ['שרוול ארוך', 'Long Sleeve'],
  ['חולצת', ''],
  ['חולצה', ''],
  ['בית', 'Home'],
  ['חוץ', 'Away'],
  ['שלישית', 'Third'],
  ['רביעית', 'Fourth'],
  ['שוער', 'Goalkeeper'],
  ['ילדים', 'Kids'],
  ['תינוק', 'Baby'],
  ['רטרו', 'Retro'],
  ['מיוחדת', 'Special'],
  ['מיוחד', 'Special'],
  ['ארוכה', 'Long Sleeve'],
  ['ארוך', 'Long Sleeve'],
  ['אימון', 'Training'],
  ['סט', 'Set'],
  ['שחור', 'Black'],
  ['שחורה', 'Black'],
  ['לבן', 'White'],
  ['לבנה', 'White'],
  ['כחול', 'Blue'],
  ['כחולה', 'Blue'],
  ['אדום', 'Red'],
  ['אדומה', 'Red'],
  ['ירוק', 'Green'],
  ['ירוקה', 'Green'],
  ['צהוב', 'Yellow'],
  ['צהובה', 'Yellow'],
  ['סגול', 'Purple'],
  ['ורוד', 'Pink'],
  ['כתום', 'Orange'],
  ['אפור', 'Grey'],
  ['זהב', 'Gold'],
  ["בז'", 'Beige'],
  ['מונדיאל', 'World Cup'],
  ['מעיל רוח', 'Windbreaker'],
  ['מהדורה מוגבלת', 'Limited Edition'],
  ['מהדורה', 'Edition'],
  ['רוכסן', 'Zip'],
  ["ז'קט", 'Jacket'],
  ['מעיל', 'Coat'],
  ['גמר', 'Final'],
  ['קריירה', 'Career'],
  ['מאמן', 'Coach'],
  ['תכלת', 'Sky Blue'],
  ['כהה', 'Dark'],
  ['צבעוני', 'Multicolour'],
  ['צבעונית', 'Multicolour'],
  ['ורודה', 'Pink'],
  ['סגולה', 'Purple'],
  ['נייבי', 'Navy'],
  ['בורדו', 'Burgundy'],
  ['חליפת', 'Kit'],
  ['ארוכות', 'Long Sleeve'],
];

// Players, collaborations, special editions and club spellings found in the
// catalogue that the team dictionary doesn't cover. Without these the whole
// English name fell back to Hebrew on English pages.
const EXTRA_NAMES: ReadonlyArray<readonly [string, string]> = [
  ['אייאקס', 'Ajax'],
  ['אוסקר גלוך', 'Oscar Gloukh'],
  ['מנור סולומון', 'Manor Solomon'],
  ["לוקה מודריץ'", 'Luka Modrić'],
  ["מודריץ'", 'Modrić'],
  ['כריסטיאנו רונאלדו', 'Cristiano Ronaldo'],
  ['רונאלדו', 'Ronaldo'],
  ['ניימאר', 'Neymar'],
  ['ליאו מסי', 'Leo Messi'],
  ['סרחיו ראמוס', 'Sergio Ramos'],
  ['אוליביה רודריגו', 'Olivia Rodrigo'],
  ['אד שירן', 'Ed Sheeran'],
  ['טראוויס סקוט', 'Travis Scott'],
  ['טראביס סקוט', 'Travis Scott'],
  ['קולדפליי', 'Coldplay'],
  ['קיד סופר', 'Kid Super'],
  ['דרגון בול', 'Dragon Ball'],
  ["ורסצ'ה", 'Versace'],
  ['סופר קלאסיקו', 'Superclásico'],
  ['אוקטוברפסט', 'Oktoberfest'],
  ['שנת הדרקון', 'Year of the Dragon'],
  ['גרסת הדרקון', 'Dragon Edition'],
  ['הפנתר השחור', 'Black Panther'],
  ['פנתר כחול', 'Blue Panther'],
  ['תוכי זהב', 'Golden Parrot'],
  ['האלווין', 'Halloween'],
  ['ניאון', 'Neon'],
  ['יונה', 'Dove'],
  ['ריו', 'Rio'],
  ['כל הקבוצות', 'All Clubs'],
  ['חגיגות', 'Celebration'],
  ['שנים', 'Years'],
  ['שנה', 'Years'],
  ['קולומביה', 'Colombia'],
  ['צילה', 'Chile'],
  ['רד בול לייפציג', 'RB Leipzig'],
  ['ר.ב. לייפציג', 'RB Leipzig'],
  ['רד בול זלצבורג', 'Red Bull Salzburg'],
  ['ריבר פלייט', 'River Plate'],
  ["בוקר ג'וניורס", 'Boca Juniors'],
  ['לידס יונייטד', 'Leeds United'],
  ['לסטר סיטי', 'Leicester City'],
  ['מונאקו', 'Monaco'],
  ['אתלטיקו', 'Atlético'],
  ['באיירן מינכן', 'Bayern Munich'],
  ['ברוסיה דורטמונד', 'Borussia Dortmund'],
  ['דורטמונד', 'Dortmund'],
  ["מנצ'סטר סיטי", 'Manchester City'],
  ['ריאל מדריד', 'Real Madrid'],
  ["פריז סן ז'רמן", 'Paris Saint-Germain'],
  ["פריז סן-ז'רמן", 'Paris Saint-Germain'],
  ['גרסה מיוחדת', 'Special Edition'],
  ['מיוחדת', 'Special'],
  ['חולצת קריירה', 'Career Shirt'],
  ['חולצת חימום', 'Warm-up Shirt'],
  ['חולצת אליפות', 'Champions Shirt'],
  ['חולצת גביע', 'Cup Shirt'],
  ['חולצת', 'Shirt'],
  ['ילדיפ', 'Kids'],
  ['ילדים', 'Kids'],
  ['ארוכה', 'Long Sleeve'],
  ['רביעית', 'Fourth'],
  ['טורקיז', 'Turquoise'],
  ['בהיר', 'Light'],
  ['חום', 'Brown'],
  ['שוער', 'Goalkeeper'],
];

let glossary: ReadonlyArray<readonly [RegExp, string]> | null = null;
function getGlossary() {
  if (glossary) return glossary;
  const pairs = [
    ...TEAM_DICTIONARY.map(([he, en]) => [normApos(he), en] as const),
    ...KIT_GLOSSARY.map(([he, en]) => [normApos(he), en] as const),
    ...EXTRA_NAMES.map(([he, en]) => [normApos(he), en] as const),
  ].sort((a, b) => b[0].length - a[0].length);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  glossary = pairs.map(([he, en]) => [new RegExp(`(^|${SEP})${esc(he)}(?=$|${SEP})`, 'g'), en] as const);
  return glossary;
}

/** Word-level Hebrew → English. Returns null if any Hebrew is left. */
export function translateHebrewName(he: string): string | null {
  let out = normApos(decodeEntities(he));
  for (const [re, en] of getGlossary()) out = out.replace(re, (_, pre) => `${pre}${en}`);
  out = out.replace(/\s+/g, ' ').trim();
  if (!out || HEBREW.test(out)) return null;
  return out;
}

export function getDisplayName(j: Jersey, locale: 'he' | 'en'): string {
  const he = decodeEntities(j.teamName);
  if (locale === 'he') return he;
  const direct = getJerseyName(j, 'en');
  if (direct && direct !== j.teamName && direct.trim() !== 'General Item' && !HEBREW.test(direct)) {
    return decodeEntities(direct);
  }
  return translateHebrewName(he) ?? he;
}
