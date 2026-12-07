import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

// Paths outside /he and /en that the locale redirect didn't catch.
export default function RootNotFound() {
  const a: React.CSSProperties = { color: '#1b1b1b', marginInlineEnd: 20, lineHeight: '44px' };
  return (
    <html lang="he" dir="rtl">
      <body style={{ background: '#F3ECDF', margin: 0, fontFamily: 'Arial, sans-serif', color: '#1b1b1b' }}>
        <div style={{ maxWidth: 560, margin: '64px auto', padding: '0 16px' }}>
          <h1 style={{ fontSize: 28 }}>אין כאן כלום.</h1>
          <p dir="ltr" style={{ textAlign: 'left' }}>Nothing here. The link may be broken.</p>
          <p>
            <a href="/he" style={a}>לדף הבית</a>
            <a href="/he/discover" style={a}>לכל החולצות</a>
            <a href="/en" style={a}>English</a>
          </p>
        </div>
      </body>
    </html>
  );
}
