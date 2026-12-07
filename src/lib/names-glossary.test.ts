import { describe, expect, it } from 'vitest';
import { translateHebrewName } from './names';

describe('translateHebrewName: catalogue names that used to stay in Hebrew', () => {
  it.each([
    ['אייאקס בית 26/27 &#8211; אוסקר גלוך', 'Ajax Home 26/27 – Oscar Gloukh'],
    ['ברצלונה x טראוויס סקוט חוץ 24/25', 'Barcelona x Travis Scott Away 24/25'],
    ['ברזיל "פנתר כחול" מיוחדת 2026', 'Brazil "Blue Panther" Special 2026'],
    ['רד בול זלצבורג בית 24/25', 'Red Bull Salzburg Home 24/25'],
    ["מנצ'סטר סיטי שנת הדרקון 23/24", 'Manchester City Year of the Dragon 23/24'],
  ])('%s', (he, en) => {
    expect(translateHebrewName(he)).toBe(en);
  });
});
