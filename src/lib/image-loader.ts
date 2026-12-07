/**
 * Custom Next.js image loader.
 *
 * Routes Shopify CDN and Yupoo images through /api/img — a server-side
 * proxy that fetches without a browser Referer header (bypasses hotlink
 * protection), resizes with sharp, converts to WebP, and caches on Vercel
 * CDN for 30 days. Uses regular bandwidth, not image-optimization credits.
 *
 * Firebase Storage URLs are publicly accessible and do not need hotlink bypass,
 * so they are served directly.
 *
 * Local static files are returned as-is (already optimized).
 */
// Pre-resized WebP copies of the homepage photo (public/images/hero/crew-<w>.webp).
// Phones get the 640px copy (~30 KB) instead of the 200 KB original.
const HERO_WIDTHS = [640, 960, 1280, 1600];
const HERO = /^\/images\/hero\/([\w-]+)\.jpg$/;

// Product photos are ~1000px at source; asking the CDN for more only upscales.
const MAX_PRODUCT_WIDTH = 1200;

export default function imageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
}): string {
  const hero = src.match(HERO);
  if (hero) {
    const w = HERO_WIDTHS.find((x) => x >= width) ?? HERO_WIDTHS[HERO_WIDTHS.length - 1];
    return `/images/hero/${hero[1]}-${w}.webp`;
  }

  // Local static files — served from Vercel edge as-is
  if (src.startsWith('/')) return src;

  // Firebase Storage URLs are publicly accessible — serve directly, no proxy needed
  if (src.includes('firebasestorage.googleapis.com')) {
    return src;
  }

  // images.weserv.nl is itself an image proxy/CDN — serve directly. Must be
  // checked before the yupoo rule: weserv URLs embed the supplier hostname
  // (soccer-jersey-yupoo.com) in their query string.
  if (src.includes('images.weserv.nl')) {
    const sep = src.includes('?') ? '&' : '?';
    return `${src}${sep}w=${Math.min(width, MAX_PRODUCT_WIDTH)}&we`;
  }

  // Shopify CDN — route through proxy to bypass hotlink protection + WebP optimisation
  if (src.includes('cdn.shopify.com')) {
    return `/api/img?url=${encodeURIComponent(src)}&w=${width}`;
  }

  // Yupoo CDN — route through proxy to bypass hotlink protection + WebP optimisation
  if (src.includes('photo.yupoo.com') || src.includes('yupoo.com')) {
    return `/api/img?url=${encodeURIComponent(src)}&w=${width}`;
  }

  // Fallback for any other URL — serve as-is (can't proxy unknown hosts)
  return src;
}
