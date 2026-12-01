import { cn } from '@/lib/utils';
import { CURRENCY } from '@/lib/constants';

interface PriceProps {
  value: number;
  /** size class: 't-price' (cards, lines) or 't-price-lg' (PDP price, cart total) */
  size?: 't-price' | 't-price-lg' | 't-label' | 't-meta';
  className?: string;
}

// Prices never mirror: always an LTR-isolated run with tabular figures.
export function Price({ value, size = 't-price', className }: PriceProps) {
  return (
    <bdi dir="ltr" className={cn('tabular-nums', size, className)}>
      {CURRENCY}
      {value}
    </bdi>
  );
}
