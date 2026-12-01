import Image from 'next/image';
import Link from 'next/link';
import { STORE } from '@/config/store';

// Real photo of real people in the shirts, darkened flat so the type reads.
// The wordmark and the one button are the only things in the accent colour.
export function HomeHero({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';

  return (
    <section className="relative isolate overflow-hidden bg-inverse text-on-inverse">
      <Image
        src={STORE.hero.image}
        alt={isHe ? STORE.hero.alt.he : STORE.hero.alt.en}
        fill
        priority
        unoptimized
        sizes="100vw"
        className="object-cover object-[50%_45%] -z-20"
      />
      <div className="absolute inset-0 -z-10" style={{ backgroundColor: 'var(--scrim-photo)' }} aria-hidden="true" />

      <div className="max-w-[1280px] mx-auto px-4 md:px-6 min-h-[76svh] md:min-h-[620px] flex flex-col items-center justify-center text-center py-16">
        <h1 className="sr-only">{isHe ? 'FootJersey · חולצות כדורגל באיכות גבוהה' : 'FootJersey · High-quality football shirts'}</h1>
        <p
          dir="ltr"
          aria-hidden="true"
          className="hero-wordmark"
          style={{ color: 'var(--accent)' }}
        >
          FootJersey
        </p>
        <p className="t-h2 mt-3 md:mt-4">
          {isHe ? 'חולצות כדורגל באיכות גבוהה' : 'High-quality football shirts'}
        </p>
        <Link
          href={`/${locale}/discover`}
          className="t-label mt-8 inline-flex items-center justify-center h-14 min-w-[220px] px-8 hover:underline underline-offset-4"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--on-accent)' }}
        >
          {isHe ? 'לכל החולצות' : 'All shirts'}
        </Link>
      </div>
    </section>
  );
}
