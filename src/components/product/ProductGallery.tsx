'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import * as Dialog from '@radix-ui/react-dialog';
import { Shirt, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLocale } from '@/hooks/useLocale';
import { cn } from '@/lib/utils';

interface ProductGalleryProps {
  images: string[];
  alt: string;
}

const withRetry = (src: string, n: number) => (n > 0 ? `${src}${src.includes('?') ? '&' : '?'}retry=${n}` : src);

export function ProductGallery({ images, alt }: ProductGalleryProps) {
  const { locale } = useLocale();
  const isHe = locale === 'he';
  const imgs = images.length > 0 ? images : [''];
  const [active, setActive] = useState(0);
  const [errors, setErrors] = useState<Set<number>>(new Set());
  const [retries, setRetries] = useState<Record<number, number>>({});
  const [zoomOpen, setZoomOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  // Active slide follows the swipe position (abs() covers RTL negative scrollLeft).
  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setActive(Math.min(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth)), imgs.length - 1));
  }, [imgs.length]);

  useEffect(() => {
    const onOnline = () => { setErrors(new Set()); setRetries({}); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  const onError = useCallback((i: number) => {
    setRetries((prev) => {
      const n = prev[i] ?? 0;
      if (n < 2) return { ...prev, [i]: n + 1 };
      setErrors((e) => new Set(e).add(i));
      return prev;
    });
  }, []);

  const goTo = useCallback((i: number) => {
    const idx = (i + imgs.length) % imgs.length;
    setActive(idx);
    const slide = trackRef.current?.children[idx] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
  }, [imgs.length]);

  const img = (src: string, i: number, opts: { priority?: boolean; sizes: string; className?: string }) =>
    !src || errors.has(i) ? (
      <div className="absolute inset-0 flex items-center justify-center bg-surface">
        <Shirt className="w-16 h-16 text-text-muted" aria-hidden="true" />
      </div>
    ) : (
      <Image
        src={withRetry(src, retries[i] ?? 0)}
        alt={imgs.length > 1 ? `${alt} (${i + 1}/${imgs.length})` : alt}
        fill
        sizes={opts.sizes}
        priority={opts.priority}
        fetchPriority={opts.priority ? 'high' : undefined}
        className={cn('object-contain mix-blend-multiply', opts.className)}
        onError={() => onError(i)}
      />
    );

  const many = imgs.length > 1;
  const chevron = 'w-11 h-11 flex items-center justify-center bg-bg border border-border text-text hover:border-border-strong';

  return (
    <div>
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide bg-surface"
          aria-roledescription={isHe ? 'גלריה' : 'gallery'}
        >
          {imgs.map((src, i) => (
            <button
              type="button"
              key={i}
              onClick={() => { setActive(i); setZoomOpen(true); }}
              className="relative w-full shrink-0 snap-start aspect-[4/5] cursor-zoom-in"
              aria-label={isHe ? 'הגדלת התמונה' : 'Enlarge image'}
            >
              {img(src, i, { priority: i === 0, sizes: '(max-width: 1024px) 100vw, 55vw', className: 'p-[4%]' })}
            </button>
          ))}
        </div>
        {many && (
          <span className="lg:hidden absolute bottom-2 end-2 px-2 h-6 inline-flex items-center bg-bg/90 border border-border t-micro text-text pointer-events-none" aria-hidden="true">
            <bdi dir="ltr">{active + 1} / {imgs.length}</bdi>
          </span>
        )}
        {many && (
          <div className="hidden lg:flex absolute inset-x-3 bottom-3 justify-between pointer-events-none">
            <button type="button" onClick={() => goTo(active - 1)} className={`${chevron} pointer-events-auto`} aria-label={isHe ? 'התמונה הקודמת' : 'Previous image'}>
              <ChevronLeft className="w-5 h-5 rtl:-scale-x-100" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => goTo(active + 1)} className={`${chevron} pointer-events-auto`} aria-label={isHe ? 'התמונה הבאה' : 'Next image'}>
              <ChevronRight className="w-5 h-5 rtl:-scale-x-100" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {many && (
        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-hide" role="group" aria-label={isHe ? 'תמונות' : 'Images'}>
          {imgs.map((src, i) => (
            <button
              type="button"
              key={i}
              onClick={() => goTo(i)}
              aria-current={i === active ? 'true' : undefined}
              aria-label={isHe ? `תמונה ${i + 1}` : `Image ${i + 1}`}
              className={cn('relative shrink-0 w-16 h-20 bg-surface border', i === active ? 'border-border-strong' : 'border-border hover:border-text-muted')}
            >
              {img(src, i, { sizes: '64px', className: 'p-1' })}
            </button>
          ))}
        </div>
      )}

      <Dialog.Root open={zoomOpen} onOpenChange={setZoomOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[90] bg-bg" />
          <Dialog.Content className="fixed inset-0 z-[91] flex flex-col bg-bg" dir={isHe ? 'rtl' : 'ltr'}>
            <Dialog.Title className="sr-only">{alt}</Dialog.Title>
            <Dialog.Description className="sr-only">
              {isHe ? 'אפשר להגדיל באצבעות. Esc לסגירה.' : 'Pinch to zoom. Press Esc to close.'}
            </Dialog.Description>
            <div className="flex items-center justify-between h-14 px-2 border-b border-border">
              <span className="t-meta text-text-muted px-2"><bdi dir="ltr">{active + 1} / {imgs.length}</bdi></span>
              <Dialog.Close className="w-11 h-11 flex items-center justify-center text-text hover:bg-surface" aria-label={isHe ? 'סגירה' : 'Close'}>
                <X className="w-5 h-5" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <div className="relative flex-1 bg-surface overflow-auto" style={{ touchAction: 'pinch-zoom' }}>
              {img(imgs[active], active, { sizes: '100vw', className: 'p-4' })}
            </div>
            {many && (
              <div className="flex justify-between gap-2 p-2 border-t border-border">
                <button type="button" onClick={() => goTo(active - 1)} className={chevron} aria-label={isHe ? 'התמונה הקודמת' : 'Previous image'}>
                  <ChevronLeft className="w-5 h-5 rtl:-scale-x-100" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => goTo(active + 1)} className={chevron} aria-label={isHe ? 'התמונה הבאה' : 'Next image'}>
                  <ChevronRight className="w-5 h-5 rtl:-scale-x-100" aria-hidden="true" />
                </button>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
