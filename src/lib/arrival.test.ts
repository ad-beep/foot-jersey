import { describe, expect, it } from 'vitest';
import { formatArrival, getArrivalWindow } from '@/lib/arrival';
import { STORE } from '@/config/store';

// Noon UTC keeps every date on the same calendar day in Asia/Jerusalem.
const at = (iso: string) => new Date(`${iso}T12:00:00Z`);
const DAY = 86_400_000;

describe('getArrivalWindow', () => {
  it('adds the lead time to today', () => {
    const w = getArrivalWindow(at('2026-11-30'), { min: 14, max: 21 }); // Monday
    expect(w.start.toISOString().slice(0, 10)).toBe('2026-12-14');
    expect(w.end.toISOString().slice(0, 10)).toBe('2026-12-21');
  });

  it('moves a Saturday end date to Sunday and keeps the window length', () => {
    const w = getArrivalWindow(at('2026-11-28'), { min: 14, max: 21 }); // end would be Sat 19 Dec
    expect(w.end.toISOString().slice(0, 10)).toBe('2026-12-20');
    expect(w.end.getUTCDay()).toBe(0);
    expect((w.end.getTime() - w.start.getTime()) / DAY).toBe(7);
  });

  it('never spans more than 7 days with the store lead time', () => {
    expect(STORE.leadTimeDays.max - STORE.leadTimeDays.min).toBeLessThanOrEqual(7);
    for (let i = 0; i < 14; i++) {
      const w = getArrivalWindow(new Date(at('2026-11-30').getTime() + i * DAY), STORE.leadTimeDays);
      expect((w.end.getTime() - w.start.getTime()) / DAY).toBeLessThanOrEqual(7);
      expect(w.end.getUTCDay()).not.toBe(6);
    }
  });
});

describe('formatArrival', () => {
  it('formats a same-month range', () => {
    const w = getArrivalWindow(at('2026-11-30'), { min: 14, max: 21 });
    expect(formatArrival(w, 'he')).toMatch(/^14\s*[–-]\s*21 בדצמבר$/);
    expect(formatArrival(w, 'en')).toMatch(/^14\s*[–-]\s*21 Dec$/);
  });

  it('formats a cross-month range with both months', () => {
    const w = getArrivalWindow(at('2026-12-10'), { min: 14, max: 21 }); // 24 Dec – 31 Dec
    const w2 = getArrivalWindow(at('2026-12-15'), { min: 14, max: 21 }); // 29 Dec – 5 Jan
    expect(formatArrival(w, 'en')).toMatch(/24\s*[–-]\s*31 Dec/);
    const en = formatArrival(w2, 'en');
    expect(en).toMatch(/Dec/);
    expect(en).toMatch(/Jan/);
    const he = formatArrival(w2, 'he');
    expect(he).toMatch(/דצמבר/);
    expect(he).toMatch(/ינואר/);
  });
});
