import { cn } from '@/lib/utils';

// Same geometry as ProductCard: 4:5 well, title, data line, price. Nothing shifts on load.
export function ProductCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse', className)} aria-hidden="true">
      <div className="aspect-[4/5] bg-surface" />
      <div className="pt-2 flex flex-col gap-1">
        <div className="h-5 w-3/4 bg-surface" />
        <div className="h-[18px] w-1/2 bg-surface" />
        <div className="h-6 w-12 bg-surface" />
      </div>
    </div>
  );
}
