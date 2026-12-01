import { describe, expect, it } from 'vitest';
import type { Jersey } from '@/types';
import { formatKitLine, formatSizeRange, getKitInfo, isSet } from '@/lib/kit-line';
import { getDisplayName } from '@/lib/names';

const j = (p: Partial<Jersey>): Jersey => ({
  id: 'x', teamName: '', league: 'spain', season: '', type: 'regular', category: '', imageUrl: '',
  additionalImages: [], isWorldCup: false, internationalTeam: '', availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
  tags: [], isLongSleeve: false, createdAt: '', price: 100, slug: 'x', ...p,
});

describe('getKitInfo', () => {
  it('parses a GoatLab-style Hebrew name', () => {
    const info = getKitInfo(j({ teamName: 'ברצלונה בית 2019/2020' }), 'he');
    expect(info.title).toBe('ברצלונה');
    expect(info.kit).toBe('home');
    expect(info.season).toBe('2019/20');
    expect(info.version).toBe('fan');
  });

  it('keeps Beitar intact and still finds the kit token', () => {
    const info = getKitInfo(j({ teamName: 'בית"ר ירושלים בית 24/25', season: '24/25', league: 'israeli_league' }), 'he');
    expect(info.title).toBe('בית"ר ירושלים');
    expect(info.kit).toBe('home');
    expect(info.season).toBe('2024/25');
  });

  it('parses an English name', () => {
    const info = getKitInfo(j({ teamName: 'אנגליה בית 2026', nameEn: 'England Home Kit World Cup 2025/26', season: '2025/26', type: 'world_cup' }), 'en');
    expect(info.title).toBe('England World Cup');
    expect(info.kit).toBe('home');
  });

  it('does not read סטוסי as a set or guess a kit', () => {
    const s = j({ teamName: 'סטוסי ברצלונה שחור', type: 'special' });
    expect(isSet(s)).toBe(false);
    expect(getKitInfo(s, 'he').kit).toBeNull();
    expect(formatKitLine(getKitInfo(s, 'he'), null, 'he')).toBe('אוהד');
  });

  it('flags kids sets', () => {
    const k = j({ teamName: 'חליפת ילדים ליברפול בית 26/27', season: '2026/27', type: 'kids' });
    expect(isSet(k)).toBe(true);
    expect(isSet(j({ teamName: 'רטרו סט ילדים פריז סן ז\'רמן בית 01/02', type: 'retro' }))).toBe(true);
    expect(isSet(j({ teamName: 'ליברפול בית 26/27' }))).toBe(false);
    const info = getKitInfo(k, 'he');
    expect(info.title).toBe('ליברפול');
    expect(getKitInfo(j({ teamName: 'תלבושת תינוק ארסנל שלישית 25/26', type: 'kids' }), 'he').title).toBe('ארסנל');
    expect(getKitInfo(j({ teamName: 'רטרו סט ילדים ברזיל בית 2002', type: 'retro' }), 'he').title).toBe('ברזיל');
    expect(info.kids).toBe(true);
    expect(formatKitLine(info, k.availableSizes, 'he')).toBe('2026/27 · בית · ילדים · S–XXL');
  });

  it('detects player version only when the name says so', () => {
    expect(getKitInfo(j({ teamName: 'ריאל מדריד בית 25/26 גרסת שחקן' }), 'he').version).toBe('player');
    expect(getKitInfo(j({ teamName: 'ריאל מדריד בית 25/26' }), 'he').version).toBe('fan');
  });

  it('builds the full data line', () => {
    const info = getKitInfo(j({ teamName: 'ארסנל חוץ 24/25', season: '2024/25' }), 'en');
    expect(formatKitLine(info, ['S', 'M', 'L', 'XL', 'XXL'], 'en')).toBe('2024/25 · Away · Fan · S–XXL');
  });
});

describe('formatSizeRange', () => {
  it('collapses contiguous runs and lists gaps', () => {
    expect(formatSizeRange(['S', 'M', 'L', 'XL', 'XXL'])).toBe('S–XXL');
    expect(formatSizeRange(['16', '18', '20', '22', '24', '26', '28'])).toBe('16–28');
    expect(formatSizeRange(['M', 'XL', 'L'])).toBe('M–XL');
    expect(formatSizeRange(['S', 'L', 'XXL'])).toBe('S L XXL');
    expect(formatSizeRange(['M'])).toBe('M');
  });
});

describe('getDisplayName', () => {
  it('translates Hebrew word by word on en', () => {
    expect(getDisplayName(j({ teamName: 'ברצלונה בית 2019/2020' }), 'en')).toBe('Barcelona Home 2019/2020');
    expect(getDisplayName(j({ teamName: 'מנצ’סטר סיטי שלישית 25/26' }), 'en')).toBe('Manchester City Third 25/26');
  });

  it('falls back to Hebrew when a word is unknown', () => {
    expect(getDisplayName(j({ teamName: 'קבוצה לא ידועה בית' }), 'en')).toBe('קבוצה לא ידועה בית');
  });

  it('uses nameEn first and returns Hebrew on he', () => {
    const x = j({ teamName: 'ברצלונה בית', nameEn: 'FC Barcelona Home' });
    expect(getDisplayName(x, 'en')).toBe('FC Barcelona Home');
    expect(getDisplayName(x, 'he')).toBe('ברצלונה בית');
  });
});
