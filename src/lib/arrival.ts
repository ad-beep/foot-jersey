// Estimated arrival window. Client-only: pages use ISR, so "today" must come
// from the visitor's clock after hydration, never from the build.

export interface ArrivalWindow {
  start: Date;
  end: Date;
}

const DAY = 24 * 60 * 60 * 1000;
const TZ = 'Asia/Jerusalem';

function weekdayInIsrael(d: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: TZ }).format(d);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(name);
}

/**
 * today + min … today + max days. A Saturday end date moves to Sunday (no
 * deliveries on Shabbat); the start moves with it so the window never grows
 * past max − min days.
 */
export function getArrivalWindow(now: Date, days: { min: number; max: number }): ArrivalWindow {
  let start = new Date(now.getTime() + days.min * DAY);
  let end = new Date(now.getTime() + days.max * DAY);
  if (weekdayInIsrael(end) === 6) {
    start = new Date(start.getTime() + DAY);
    end = new Date(end.getTime() + DAY);
  }
  return { start, end };
}

/** "14–21 בדצמבר" / "14–21 Dec" */
export function formatArrival(win: ArrivalWindow, locale: 'he' | 'en'): string {
  const fmt = new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
    day: 'numeric',
    month: locale === 'he' ? 'long' : 'short',
    timeZone: TZ,
  });
  // formatRange exists in every browser we target; keep a fallback for old runtimes.
  const f = fmt as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };
  if (typeof f.formatRange === 'function') return f.formatRange(win.start, win.end);
  return `${fmt.format(win.start)} – ${fmt.format(win.end)}`;
}
