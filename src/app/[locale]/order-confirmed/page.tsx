// src/app/[locale]/order-confirmed/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { fetchJerseys } from '@/lib/google-sheets';
import { OrderConfirmedClient } from './client';
import type { Jersey } from '@/types';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Order confirmed',
  robots: { index: false, follow: false },
};

export default async function OrderConfirmedPage() {
  let allJerseys: Jersey[] = [];
  try {
    allJerseys = await fetchJerseys();
  } catch {
    allJerseys = [];
  }

  return (
    <Suspense fallback={
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--surface)' }}>
        <div className="animate-spin rounded-full" style={{ width: 24, height: 24, border: '2px solid var(--border-strong)', borderTopColor: 'transparent' }} />
      </div>
    }>
      <OrderConfirmedClient allJerseys={allJerseys} />
    </Suspense>
  );
}
