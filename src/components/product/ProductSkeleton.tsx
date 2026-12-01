// PDP loading state with the same two-column geometry as the page.
export function ProductSkeleton() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-4 md:pt-8 animate-pulse" aria-hidden="true">
      <div className="h-[18px] w-40 bg-surface mb-4" />
      <div className="lg:grid lg:grid-cols-[55fr_45fr] lg:gap-12">
        <div className="aspect-[4/5] bg-surface -mx-4 md:mx-0 mb-6 lg:mb-0" />
        <div className="flex flex-col gap-4">
          <div className="h-9 w-3/4 bg-surface" />
          <div className="h-[18px] w-1/2 bg-surface" />
          <div className="h-8 w-24 bg-surface" />
          <div className="flex gap-2">
            {Array.from({ length: 5 }, (_, i) => <div key={i} className="w-12 h-12 bg-surface" />)}
          </div>
          <div className="h-14 w-full bg-surface" />
        </div>
      </div>
    </div>
  );
}
