'use client';

import { cn } from '@/lib/utils';

type BadgeVariant = 'default' | 'accent' | 'cta' | 'success' | 'error';

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-[rgba(255,255,255,0.12)] text-white',
  accent:  'bg-[var(--gold)] text-[var(--ink)]',
  cta:     'bg-[var(--flare)] text-white',
  success: 'bg-[var(--success)] text-[var(--ink)]',
  error:   'bg-[var(--error)] text-white',
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

// Tag-shaped, not a generic pill: a clipped corner like a price/match tag.
export function Badge({ variant = 'default', className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center font-playfair text-[11px] font-extrabold uppercase tracking-[0.08em] px-2.5 py-1',
        variantStyles[variant],
        className,
      )}
      style={{ clipPath: 'polygon(0 0, 100% 0, 100% 70%, 92% 100%, 0 100%)' }}
      {...props}
    />
  );
}
