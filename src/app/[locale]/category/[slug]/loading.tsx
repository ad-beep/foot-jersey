import { ProductWall } from '@/components/listing/ProductWall';

export default function Loading() {
  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8" aria-busy="true">
      <div className="animate-pulse">
        <div className="h-[18px] w-40 bg-surface mb-3" />
        <div className="h-9 w-56 bg-surface" />
        <div className="mt-6 flex gap-2">
          {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-11 w-20 bg-surface" />)}
        </div>
      </div>
      <ProductWall jerseys={[]} loading className="mt-10" />
    </div>
  );
}
