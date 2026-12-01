import type { Metadata } from 'next';
import { fetchJerseys } from '@/lib/google-sheets';
import type { Jersey } from '@/types';
import ProfileClient from './client';

export const metadata: Metadata = {
  title: 'Account',
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  let allJerseys: Jersey[] = [];
  try {
    allJerseys = await fetchJerseys();
  } catch {
    allJerseys = [];
  }

  return <ProfileClient allJerseys={allJerseys} />;
}
