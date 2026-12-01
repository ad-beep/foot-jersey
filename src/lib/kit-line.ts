// The "kit ledger": one consistent data line per product.
// club · season · kit type · version, parsed from the catalogue name.
// Exact-token matching only, so בית"ר stays Beitar and סטוסי is not סט.
import type { Jersey } from '@/types';
import { normalizeSeason } from '@/lib/utils';
import { decodeEntities, getDisplayName } from '@/lib/names';
import { ALL_SIZES, KIDS_SIZES } from '@/lib/constants';

export type Kit = 'home' | 'away' | 'third' | 'fourth' | 'gk';

export interface KitInfo {
  title: string;
  season: string;
  kit: Kit | null;
  version: 'fan' | 'player';
  longSleeve: boolean;
  kids: boolean;
  special: boolean;
}

const SPLIT = /[\s\-–,()\/]+/;
const HE_KIT: Record<string, Kit> = { 'בית': 'home', 'חוץ': 'away', 'שלישית': 'third', 'רביעית': 'fourth', 'שוער': 'gk' };
const EN_KIT: Record<string, Kit> = { home: 'home', away: 'away', third: 'third', fourth: 'fourth', gk: 'gk', goalkeeper: 'gk' };

const KIT_LABEL: Record<Kit, { he: string; en: string }> = {
  home: { he: 'בית', en: 'Home' },
  away: { he: 'חוץ', en: 'Away' },
  third: { he: 'שלישית', en: 'Third' },
  fourth: { he: 'רביעית', en: 'Fourth' },
  gk: { he: 'שוער', en: 'GK' },
};

export function kitLabel(kit: Kit, locale: 'he' | 'en'): string {
  return KIT_LABEL[kit][locale];
}

const tokens = (s: string) => decodeEntities(s).split(SPLIT).filter(Boolean);

function findKit(sources: string[]): Kit | null {
  for (const src of sources) {
    for (const t of tokens(src)) {
      if (HE_KIT[t]) return HE_KIT[t];
      const en = EN_KIT[t.toLowerCase()];
      if (en) return en;
    }
  }
  return null;
}

const SEASON_IN_NAME = /(?:^|[^\d])((?:19|20)?\d{2}\/(?:19|20)?\d{2})(?!\d)/;

function seasonOf(j: Jersey): string {
  const field = normalizeSeason(j.season || '');
  if (field) return field;
  const m = decodeEntities(j.teamName).match(SEASON_IN_NAME);
  return m ? normalizeSeason(m[1]) : '';
}

const SEP = `[\\s\\-–,()\\/]`;
const STRIP_PATTERNS: RegExp[] = [
  // seasons and bare years
  /(?:19|20)?\d{2}\/(?:19|20)?\d{2}(?!\d)/g,
  /(?<!\d)(?:19|20)\d{2}(?!\d)/g,
  // Hebrew kit tokens (exact)
  new RegExp(`(^|${SEP})(?:בית|חוץ|שלישית|רביעית|שוער)(?=$|${SEP})`, 'g'),
  // kids/set product-kind prefixes: the data line already says ילדים, so the title starts with the club
  /^\s*(?:רטרו\s+)?(?:חליפת ילדים|סט ילדים|תלבושת תינוק)(?=\s)/,
  /^\s*(?:Retro\s+)?(?:Kids Kit|Kids Set|Baby Kit)(?=\s)/i,
  // leading "חולצת"
  /^\s*חולצת(?=\s)/,
  // English kit words
  /\b(?:home|away|third|fourth|gk|goalkeeper|kit|jersey|shirt)\b/gi,
];

function stripTitle(name: string): string {
  let out = decodeEntities(name);
  for (const re of STRIP_PATTERNS) out = out.replace(re, (m, pre) => (typeof pre === 'string' && /^\s|^[-–,()/]/.test(pre) ? pre : ' '));
  out = out.replace(/\s+/g, ' ').replace(/^[\s\-–,·]+|[\s\-–,·]+$/g, '').trim();
  return out;
}

export function getKitInfo(j: Jersey, locale: 'he' | 'en'): KitInfo {
  const he = decodeEntities(j.teamName);
  const enName = getDisplayName(j, 'en');
  const kit = findKit([he, enName, ...(j.tags || [])]);
  const isPlayer = /גרסת שחקן/.test(he) || /player (version|issue)/i.test(enName);
  const display = getDisplayName(j, locale);
  const title = stripTitle(display) || display;
  const kids = j.type === 'kids' || tokens(he).some((t) => t === 'ילדים' || t === 'תינוק');
  return {
    title,
    season: seasonOf(j),
    kit,
    version: isPlayer ? 'player' : 'fan',
    longSleeve: !!j.isLongSleeve || tokens(he).some((t) => t === 'ארוכה' || t === 'ארוך'),
    kids,
    special: j.type === 'special',
  };
}

/** "S–XXL" when contiguous in the canonical order, else "M L XL". */
export function formatSizeRange(sizes: readonly string[]): string {
  if (!sizes.length) return '';
  const order: readonly string[] = sizes.every((s) => (KIDS_SIZES as readonly string[]).includes(s)) ? KIDS_SIZES : ALL_SIZES;
  const idx = sizes.map((s) => order.indexOf(s)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return sizes.join(' ');
  if (idx.length === 1) return order[idx[0]];
  const contiguous = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  return contiguous ? `${order[idx[0]]}–${order[idx[idx.length - 1]]}` : idx.map((i) => order[i]).join(' ');
}

/** Ordered parts of the data line. Render each inside <bdi>. Unknown kit is omitted, never guessed. */
export function kitLineParts(info: KitInfo, sizes: readonly string[] | null, locale: 'he' | 'en', opts: { longVersion?: boolean } = {}): string[] {
  const he = locale === 'he';
  const parts: string[] = [];
  if (info.season) parts.push(info.season);
  if (info.kit) parts.push(kitLabel(info.kit, locale));
  if (info.kids) parts.push(he ? 'ילדים' : 'Kids');
  else if (info.version === 'player') parts.push(opts.longVersion ? (he ? 'גרסת שחקן' : 'Player version') : he ? 'שחקן' : 'Player');
  else parts.push(opts.longVersion ? (he ? 'גרסת אוהד' : 'Fan version') : he ? 'אוהד' : 'Fan');
  if (info.longSleeve) parts.push(he ? 'שרוול ארוך' : 'Long sleeve');
  if (sizes && sizes.length) parts.push(formatSizeRange(sizes));
  return parts;
}

export function formatKitLine(info: KitInfo, sizes: readonly string[] | null, locale: 'he' | 'en'): string {
  return kitLineParts(info, sizes, locale).join(' · ');
}

/** Sets already include shorts: kids type, a "סט" token, or any "חליפ…" name. */
export function isSet(j: Jersey): boolean {
  const he = decodeEntities(j.teamName);
  return j.type === 'kids' || tokens(he).includes('סט') || he.includes('חליפ');
}
