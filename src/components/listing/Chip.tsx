import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  count?: number;
}

/** 44px chip. Selected = inverse fill (never a thicker border) + aria-pressed. */
export function Chip({ selected = false, count, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        't-label shrink-0 inline-flex items-center gap-1 h-11 px-3 border whitespace-nowrap',
        selected ? 'bg-inverse text-on-inverse border-inverse' : 'bg-bg text-text border-border hover:border-border-strong',
        props.disabled && !selected && 'text-text-muted hover:border-border cursor-not-allowed',
        className,
      )}
      {...props}
    >
      {children}
      {count !== undefined && (
        <span className={cn('tabular-nums', selected ? 'text-on-inverse' : 'text-text-muted')}>
          (<bdi dir="ltr">{count}</bdi>)
        </span>
      )}
    </button>
  );
}

/** Same look as Chip, for navigation (a link, not a toggle). */
export function ChipLink({ className, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <Link
      href={href}
      className={cn('t-label shrink-0 inline-flex items-center h-11 px-3 border border-border bg-bg text-text whitespace-nowrap hover:border-border-strong', className)}
      {...props}
    />
  );
}
