'use client';

import { forwardRef, useImperativeHandle, useRef } from 'react';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/utils';
import { KIDS_SIZES, ALL_SIZES } from '@/lib/constants';
import type { Size, JerseyType } from '@/types';

export interface SizeSelectorHandle {
  /** focus the first size that can be chosen */
  focusFirst: () => void;
}

interface SizeSelectorProps {
  availableSizes: Size[];
  selectedSize: Size | null;
  onSelect: (size: Size) => void;
  jerseyType: JerseyType;
  /** show "Choose a size." under the buttons */
  error?: boolean;
  labelledBy?: string;
  onOutOfStockClick?: (size: Size) => void;
}

// Buttons, never a dropdown; nothing preselected. Radio semantics with a roving tabindex.
export const SizeSelector = forwardRef<SizeSelectorHandle, SizeSelectorProps>(function SizeSelector(
  { availableSizes, selectedSize, onSelect, jerseyType, error = false, labelledBy, onOutOfStockClick },
  ref,
) {
  const { locale, isRtl } = useLocale();
  const isHe = locale === 'he';
  const isKids = jerseyType === 'kids';
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const sizes = (isKids ? [...KIDS_SIZES] : [...ALL_SIZES]) as unknown as Size[];
  const available = new Set(availableSizes);
  // Kids rows without numeric sizes in the sheet: treat every kids size as available.
  const hasKidsData = isKids && availableSizes.some((s) => /^\d{2}$/.test(String(s)));
  const isOut = (s: Size) => (isKids ? hasKidsData && !available.has(s) : availableSizes.length > 0 && !available.has(s));

  const firstAvailable = Math.max(0, sizes.findIndex((s) => !isOut(s)));
  const selectedIdx = selectedSize ? sizes.indexOf(selectedSize) : -1;
  const tabStop = selectedIdx >= 0 ? selectedIdx : firstAvailable;

  useImperativeHandle(ref, () => ({ focusFirst: () => btnRefs.current[firstAvailable]?.focus() }), [firstAvailable]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const fwd = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const back = isRtl ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (e.key === fwd || e.key === 'ArrowDown') next = (i + 1) % sizes.length;
    else if (e.key === back || e.key === 'ArrowUp') next = (i - 1 + sizes.length) % sizes.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = sizes.length - 1;
    if (next < 0) return;
    e.preventDefault();
    btnRefs.current[next]?.focus();
    if (!isOut(sizes[next])) onSelect(sizes[next]);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={labelledBy} aria-invalid={error || undefined} aria-describedby={error ? 'size-error' : undefined}>
        {sizes.map((size, i) => {
          const selected = selectedSize === size;
          const out = isOut(size);
          return (
            <button
              key={size}
              ref={(el) => { btnRefs.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={i === tabStop ? 0 : -1}
              aria-label={out ? (isHe ? `${size}, אזלה. לחצו לקבלת התראה` : `${size}, sold out. Tap to get notified`) : size}
              onKeyDown={(e) => onKeyDown(e, i)}
              onClick={() => (out ? onOutOfStockClick?.(size) : onSelect(size))}
              className={cn(
                't-label tabular-nums min-w-12 h-12 px-3 border',
                selected
                  ? 'bg-inverse text-on-inverse border-inverse'
                  : out
                    ? 'bg-surface text-text-muted border-border line-through'
                    : 'bg-bg text-text border-border hover:border-border-strong',
              )}
            >
              {size}
            </button>
          );
        })}
      </div>
      {error && (
        <p id="size-error" className="t-meta text-error mt-2" role="alert">
          {isHe ? 'בחרו מידה.' : 'Choose a size.'}
        </p>
      )}
    </div>
  );
});
