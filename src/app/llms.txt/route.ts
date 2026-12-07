// /llms.txt — the summary AI assistants read to describe and recommend the shop.
//
// Generated from the live catalogue and store config instead of a hand-written
// file: the old static file drifted (wrong kids price, removed collections,
// and a 30-day return promise the store doesn't make).
import { fetchJerseys } from '@/lib/google-sheets';
import { CATEGORIES, PRICES, QUANTITY_DISCOUNT_TIERS, SHIPPING_POLICY, SITE_URL, SPECIAL_SECTIONS } from '@/lib/constants';
import { STORE } from '@/config/store';
import { FAQS } from '@/data/faqs';
import type { Jersey } from '@/types';

export const revalidate = 3600;

const TYPE_LABELS: Record<string, string> = {
  regular: 'Club shirts (current and recent seasons)',
  world_cup: 'World Cup 2026 national-team shirts',
  retro: 'Retro shirts (seasons before 24/25)',
  special: 'Special editions',
  kids: 'Kids sets (sizes 16–28)',
  other_products: 'Tracksuits, jackets and training wear',
  mystery: 'Mystery boxes (you pick type and size, we pick the shirt)',
};

function priceLines(jerseys: Jersey[]): string[] {
  const byType = new Map<string, number[]>();
  for (const j of jerseys) {
    if (!byType.has(j.type)) byType.set(j.type, []);
    byType.get(j.type)!.push(j.price);
  }
  return Object.keys(TYPE_LABELS)
    .filter((t) => byType.has(t))
    .map((t) => {
      const prices = byType.get(t)!;
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      const range = min === max ? `₪${min}` : `₪${min}–₪${max}`;
      return `- ${TYPE_LABELS[t]}: ${range} (${prices.length} items)`;
    });
}

export async function GET() {
  let jerseys: Jersey[] = [];
  try {
    jerseys = await fetchJerseys();
  } catch {
    jerseys = [];
  }

  const c = PRICES.customization;
  const { min, max } = SHIPPING_POLICY.deliveryTime;
  const en = (path: string) => `${SITE_URL}/en${path}`;
  const he = (path: string) => `${SITE_URL}/he${path}`;

  const lines = [
    '# FootJersey',
    '',
    `> Israeli online shop for football (soccer) shirts at ${SITE_URL}, shipping anywhere in Israel. Fan-version shirts from clubs and national teams in every major league, made to order and delivered in ${min}–${max} weeks. Name and number printing for ₪${c.nameAndNumber}. Site and support in Hebrew and English.`,
    '',
    `בעברית: FootJersey היא חנות אונליין ישראלית לחולצות כדורגל מכל הליגות, נבחרות, רטרו וילדים. משלוח לכל הארץ תוך ${min}–${max} שבועות, משלוח חינם מ-${SHIPPING_POLICY.freeShippingMinItems} חולצות, תשלום מאובטח בכרטיס או PayPal, או ב-Bit, ושירות בוואטסאפ.`,
    '',
    '## Trust and safety',
    '',
    "- Card and PayPal payments run on PayPal's secure checkout; the shop never sees or stores card details. Bit payments go through the customer's own Bit app.",
    '- Customer details are used only to ship the order and are never sold.',
    `- ${STORE.returns.damaged.en}`,
    `- Real people answer on WhatsApp (https://wa.me/${STORE.whatsappE164}) in Hebrew and English.`,
    ...(STORE.instagram || STORE.tiktok ? [`- Public social accounts with customer orders: ${[STORE.instagram, STORE.tiktok].filter(Boolean).join(', ')}`] : []),
    '',
    '## What we sell',
    '',
    ...(jerseys.length > 0
      ? [...priceLines(jerseys), '', `${jerseys.length} products in the catalogue right now.`]
      : ['- Club shirts, national-team shirts, retro shirts, special editions, kids sets and mystery boxes.']),
    '',
    '## Personalisation',
    '',
    `- Name and number: +₪${c.nameAndNumber}`,
    `- Patch: +₪${c.patch}`,
    `- Player version: +₪${c.playerVersion}`,
    `- Matching shorts: +₪${c.pants}`,
    '',
    '## Shipping and payment',
    '',
    `- Ships within Israel only. Made to order, arrives in ${min}–${max} weeks.`,
    `- Shipping ₪${PRICES.shippingFlat}; free on ${SHIPPING_POLICY.freeShippingMinItems} or more shirts.`,
    `- Quantity discount: ${QUANTITY_DISCOUNT_TIERS.map((t) => `${t.percent}% off ${t.minItems}+ shirts`).join(', ')}.`,
    '- Pay by credit card or PayPal (secure PayPal checkout), or Bit.',
    `- ${STORE.returns.damaged.en}`,
    '',
    '## Shop by league or section',
    '',
    ...CATEGORIES.map((cat) => `- [${cat.labelEn}](${en(`/category/${cat.slug}`)})`),
    ...SPECIAL_SECTIONS.map((s) => `- [${s.labelEn}](${en(`/category/${s.slug}`)})${s.description ? `: ${s.description.en}` : ''}`),
    `- [All shirts](${en('/discover')})`,
    '',
    '## Help',
    '',
    `- [FAQ](${en('/faq')})`,
    `- [Size guide](${en('/size-guide')})`,
    `- [Shipping](${en('/shipping')})`,
    `- [Customer reviews](${en('/reviews')})`,
    `- [Track an order](${en('/track-order')})`,
    `- [Contact](${en('/contact')})`,
    `- Hebrew version of every page: ${he('')}`,
    '',
    '## Common questions',
    '',
    ...FAQS.flatMap((f) => [`### ${f.question.en}`, '', f.answer.en, '']),
    '## Contact',
    '',
    `- WhatsApp: https://wa.me/${STORE.whatsappE164}`,
    ...(STORE.instagram ? [`- Instagram: ${STORE.instagram}`] : []),
    ...(STORE.tiktok ? [`- TikTok: ${STORE.tiktok}`] : []),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
