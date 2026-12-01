import { describe, expect, it } from 'vitest';
import { normalizeSeason, generateSlug } from '@/lib/utils';

describe('normalizeSeason', () => {
  it('fixes a two-digit season that was blindly expanded into the wrong century', () => {
    expect(normalizeSeason('2096/97')).toBe('1996/97');
    expect(normalizeSeason('2099/00')).toBe('1999/00');
    expect(normalizeSeason('2098/99')).toBe('1998/99');
    expect(normalizeSeason('2087/88')).toBe('1987/88');
  });

  it('leaves an already-correct 4-digit season unchanged', () => {
    expect(normalizeSeason('2025/26')).toBe('2025/26');
    expect(normalizeSeason('2019/20')).toBe('2019/20');
  });

  it('expands a raw two-digit season using the same >=50 rule', () => {
    expect(normalizeSeason('96/97')).toBe('1996/97');
    expect(normalizeSeason('25/26')).toBe('2025/26');
  });

  it('leaves non-range seasons (bare year, empty) unchanged', () => {
    expect(normalizeSeason('2026')).toBe('2026');
    expect(normalizeSeason('')).toBe('');
  });
});

describe('generateSlug', () => {
  it('does not duplicate the season when it is already baked into the team name (bare year)', () => {
    expect(generateSlug('ארגנטינה בית 2026', '2026')).toBe('ארגנטינה-בית-2026');
  });

  it('does not duplicate the season when the team name encodes it as a different-looking season range', () => {
    // "קורסאו חוץ 2026" (World Cup kit) + season "2025/26" — same season, phrased differently.
    expect(generateSlug('קורסאו חוץ 2026', '2025/26')).toBe('קורסאו-חוץ-2026');
  });

  it('does not duplicate a short-form season already in the team name, and strips the bad century from the season', () => {
    expect(generateSlug('ברצלונה חוץ 96/97', '2096/97')).toBe('ברצלונה-חוץ-96-97');
  });

  it('still appends the season when the team name does not already encode it', () => {
    expect(generateSlug('ליברפול בית', '2025/26')).toBe('ליברפול-בית-2025-26');
  });

  it('never leaves a raw slash in the slug', () => {
    const slug = generateSlug('ריאל מדריד בית 19/20', '2019/20');
    expect(slug).not.toContain('/');
  });
});
