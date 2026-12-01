'use client';

import { useCallback, useRef, useState } from 'react';
const Chevron = ({ flip }: { flip?: boolean }) => (
  <svg viewBox="0 0 24 24" className={'w-5 h-5 rtl:-scale-x-100' + (flip ? ' -scale-x-100 rtl:scale-x-100' : '')} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
);

// Position of card i relative to the active one, wrapped so the ring is endless.
function offsetOf(i: number, active: number, n: number) {
  let d = i - active;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

interface Props {
  cards: React.ReactNode[];
  isHe: boolean;
}

// 3D ring, moved only by the shopper: arrows, swipe, or arrow keys while it
// has focus. No autoplay, no floating, no glow. Side cards are tilted and
// dimmed; only the front card is interactive.
export function MostWantedRing({ cards, isHe }: Props) {
  const n = cards.length;
  const [active, setActive] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = useCallback((step: number) => setActive((a) => (a + step + n) % n), [n]);
  // In RTL the next card sits to the left.
  const dir = isHe ? -1 : 1;

  return (
    <>
      <div
        className="relative mt-6 h-[450px] sm:h-[520px] md:h-[600px] [perspective:1200px]"
        tabIndex={0}
        aria-label={isHe ? 'השתמשו בחיצים כדי לעבור בין החולצות' : 'Use the arrow keys to move between shirts'}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(dir); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-dir); }
        }}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(dx < 0 ? dir : -dir);
        }}
      >
        {cards.map((card, i) => {
          const d = offsetOf(i, active, n);
          const abs = Math.abs(d);
          if (abs > 2) return null;
          const x = d * dir;
          return (
            <div
              key={i}
              className="absolute top-0 left-1/2 w-[68%] sm:w-[300px] md:w-[320px] transition-[transform,opacity] duration-300 ease-out"
              style={{
                transform: `translateX(calc(-50% + ${x * 62}%)) translateZ(${-abs * 140}px) rotateY(${-x * 28}deg) scale(${1 - abs * 0.1})`,
                opacity: abs === 0 ? 1 : abs === 1 ? 0.55 : 0.25,
                zIndex: 10 - abs,
              }}
              aria-hidden={abs !== 0}
              ref={(el) => { if (el) el.inert = abs !== 0; }}
            >
              <div className="bg-bg p-2 border border-border">{card}</div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => go(-1)}
          className="absolute top-[38%] start-2 md:start-[max(1rem,calc(50%-560px))] z-20 w-11 h-11 flex items-center justify-center bg-bg border border-border-strong text-text hover:bg-surface"
          aria-label={isHe ? 'החולצה הקודמת' : 'Previous shirt'}
        >
          <Chevron flip />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          className="absolute top-[38%] end-2 md:end-[max(1rem,calc(50%-560px))] z-20 w-11 h-11 flex items-center justify-center bg-bg border border-border-strong text-text hover:bg-surface"
          aria-label={isHe ? 'החולצה הבאה' : 'Next shirt'}
        >
          <Chevron />
        </button>
      </div>

      <p className="t-meta text-text-muted text-center tabular-nums" aria-live="polite">
        <bdi dir="ltr">{String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</bdi>
      </p>
    </>
  );
}
