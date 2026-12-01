import type { Metadata } from 'next';
import AuthClient from './client';

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = params.locale === 'he';
  return {
    title: isHe ? 'כניסה לחשבון' : 'Sign in',
    robots: { index: false, follow: false },
  };
}

export default function AuthPage() {
  return <AuthClient />;
}
