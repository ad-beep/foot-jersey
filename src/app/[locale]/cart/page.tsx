import type { Metadata } from 'next';
import { CartPageClient } from './client';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  return {
    title: params.locale === 'he' ? 'סל' : 'Cart',
    robots: { index: false, follow: false },
  };
}

export default function CartPage() {
  return <CartPageClient />;
}
