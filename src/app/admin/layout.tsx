import { Montserrat } from 'next/font/google';
import { AdminGuard } from '@/components/admin/AdminGuard';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import type { Metadata } from 'next';
import '../globals.css';

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Admin — FootJersey',
  robots: { index: false, follow: false },
  // Lets Chrome/Edge install the admin as its own desktop app (taskbar icon,
  // own window). Scoped to /admin so the shop itself is not part of it.
  manifest: '/admin.webmanifest',
  icons: { icon: '/admin-app/icon-192.png', apple: '/admin-app/icon-192.png' },
};

export const viewport = { themeColor: '#0a0a0a' };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={montserrat.variable} suppressHydrationWarning>
      <body className="font-sans bg-[#0a0a0a] text-white min-h-screen" suppressHydrationWarning>
        <AdminGuard>
          <div className="flex min-h-screen">
            <AdminSidebar />
            <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
              {children}
            </main>
          </div>
        </AdminGuard>
      </body>
    </html>
  );
}
