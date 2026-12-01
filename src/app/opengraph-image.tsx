import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'FootJersey · Football shirts from every league';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

// White ground, ink type, nothing else. (ImageResponse needs literal colours, not CSS variables.)
const BG = '#F3ECDF';
const INK = '#1F1A14';
const MUTED = '#62594B';

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          backgroundColor: BG,
          color: INK,
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 800 }}>FootJersey</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, maxWidth: 980 }}>
            Football shirts from ₪100. Name and number, ₪10.
          </div>
          <div style={{ fontSize: 30, color: MUTED }}>High-quality football shirts, made to order, shipped across Israel.</div>
        </div>
        <div style={{ display: 'flex', borderTop: `2px solid ${INK}`, paddingTop: 24, fontSize: 26 }}>shopfootjersey.com</div>
      </div>
    ),
    { ...size },
  );
}
