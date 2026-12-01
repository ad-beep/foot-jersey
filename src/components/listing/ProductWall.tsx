import { cn } from '@/lib/utils';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductCardSkeleton } from '@/components/product/ProductCardSkeleton';
import type { Jersey } from '@/types';

export const WALL_GRID = 'grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-4 lg:gap-y-10';

interface ProductWallProps {
  jerseys: Jersey[];
  /** first N cards load eagerly with fetchpriority=high */
  priorityCount?: number;
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
  /** optional tile inserted at a 0-based grid position */
  insert?: { at: number; node: React.ReactNode };
}

export function ProductWall({ jerseys, priorityCount = 4, loading = false, skeletonCount = 8, className, insert }: ProductWallProps) {
  if (loading) {
    return (
      <div className={cn(WALL_GRID, className)}>
        {Array.from({ length: skeletonCount }).map((_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    );
  }
  const cells: React.ReactNode[] = jerseys.map((j, i) => <ProductCard key={j.id} jersey={j} priority={i < priorityCount} />);
  if (insert && jerseys.length > insert.at) cells.splice(insert.at, 0, <div key="__insert">{insert.node}</div>);
  return <div className={cn(WALL_GRID, className)}>{cells}</div>;
}
