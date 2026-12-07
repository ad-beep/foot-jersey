'use client';

// Last-resort page when the whole layout fails. It can't use the site's
// components or fonts, so it is plain HTML in both languages.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const box: React.CSSProperties = { maxWidth: 560, margin: '64px auto', padding: '0 16px', fontFamily: 'Arial, sans-serif', color: '#1b1b1b' };
  const btn: React.CSSProperties = { height: 48, padding: '0 24px', background: '#1b1b1b', color: '#fff', border: 0, cursor: 'pointer', fontSize: 16 };
  const a: React.CSSProperties = { color: '#1b1b1b', marginInlineEnd: 20, lineHeight: '44px' };
  return (
    <html lang="he" dir="rtl">
      <body style={{ background: '#F3ECDF', margin: 0 }}>
        <div style={box}>
          <h1 style={{ fontSize: 28 }}>משהו נשבר אצלנו.</h1>
          <p>זה לא אתם. נסו שוב, ואם זה חוזר, כתבו לנו בוואטסאפ. העגלה שלכם שמורה.</p>
          <div dir="ltr" style={{ textAlign: 'left', marginTop: 24 }}>
            <h2 style={{ fontSize: 20 }}>Something broke on our side.</h2>
            <p>It&apos;s not you. Try again, and if it keeps happening, message us on WhatsApp. Your cart is saved.</p>
          </div>
          <p style={{ marginTop: 24 }}>
            <button type="button" onClick={reset} style={btn}>לנסות שוב · Try again</button>
          </p>
          <p>
            <a href="/he" style={a}>דף הבית</a>
            <a href="/en" style={a}>Home (English)</a>
            <a href="https://wa.me/972584140508" style={a}>WhatsApp</a>
          </p>
        </div>
      </body>
    </html>
  );
}
