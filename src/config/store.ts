// Single source for owner-supplied business facts.
// Rule: a value the owner has not confirmed is `null` with a TODO(owner) note.
// A null renders nothing. The word "TODO" must never reach the page.
import { SHIPPING_POLICY } from '@/lib/constants';

type Bi = { he: string; en: string };

export interface MysteryBoxFacts {
  canHe: string[];
  cannotHe: string[];
  canEn: string[];
  cannotEn: string[];
}

const weeksToDays = (w: number) => w * 7;

export const STORE = {
  legalName: null as string | null, // TODO(owner): registered business name
  businessIdType: null as Bi | null, // TODO(owner): e.g. { he: 'עוסק מורשה', en: 'Licensed dealer no.' }
  businessId: null as string | null, // TODO(owner): registered business number
  email: null as string | null, // TODO(owner): public contact email
  phoneDisplay: '058-414-0508' as string | null, // TODO(owner): already shown on the legal pages; confirm it is the public number
  whatsappE164: '972544517719',
  instagram: 'https://www.instagram.com/foot_jersey4' as string | null,
  tiktok: 'https://www.tiktok.com/@foot.jerseys4' as string | null,

  // Homepage hero photo (owner's own group shot, 1600x900).
  hero: {
    image: '/images/hero/crew.jpg',
    alt: { he: 'חבורה עם הגב למצלמה, כל אחד בחולצת כדורגל אחרת', en: 'A group with their backs to the camera, each in a different football shirt' },
  },

  // The shirts shown in the latest promoted TikTok video, in the order they
  // appear. TODO(owner): fill with product ids and the video link after each
  // campaign. When empty, the homepage row falls back to real best sellers,
  // then to the newest shirts, and labels itself honestly either way.
  featuredFromVideo: {
    productIds: [] as string[],
    videoUrl: null as string | null,
  },

  stats: {
    ordersDelivered: null as number | null, // TODO(owner): real count from order data
    mysteryBoxesDelivered: null as number | null, // TODO(owner): real count from order data
  },

  // TODO(owner): wording for plain vs personalised shirts needs a lawyer.
  // Until then only the damaged-goods line below is shown.
  returns: {
    plain: null as Bi | null,
    personalized: null as Bi | null,
    damaged: {
      he: 'מוצר פגום מוחלף בחינם.',
      en: 'A faulty item is replaced free of charge.',
    } as Bi,
  },

  about: {
    ownerName: null as string | null, // TODO(owner): a real name for the About page, or leave null
    ownerPhotoUrl: null as string | null, // TODO(owner): a real photo, or leave null
    he: null as string | null,
    en: null as string | null,
  },

  accessibility: {
    coordinatorName: null as string | null, // TODO(owner): accessibility coordinator
    phone: null as string | null, // TODO(owner)
    email: null as string | null, // TODO(owner)
    updated: '2026-11-30', // TODO(owner): confirm after an accessibility audit
  },

  // TODO(owner): confirm exactly what each box can and can't contain.
  // The "can" lists restate the rules already published on the mystery-box page.
  mysteryBoxes: {
    'retro-mystery': {
      canHe: ['חולצת מועדון מעונה שלפני 2006'],
      cannotHe: [],
      canEn: ['A club shirt from a season before 2006'],
      cannotEn: [],
    },
    '2526-mystery': {
      canHe: ['חולצת מועדון מעונת 25/26'],
      cannotHe: [],
      canEn: ['A club shirt from the 25/26 season'],
      cannotEn: [],
    },
    'world-cup-mystery': {
      canHe: ['חולצת נבחרת למונדיאל 2026'],
      cannotHe: [],
      canEn: ['A national-team shirt for the 2026 World Cup'],
      cannotEn: [],
    },
    'mixed-mystery': {
      canHe: ['כל חולצה מהקטלוג: רטרו, עונה נוכחית, מונדיאל או מהדורה מיוחדת'],
      cannotHe: [],
      canEn: ['Any shirt in the catalogue: retro, current season, World Cup or special'],
      cannotEn: [],
    },
  } as Record<string, MysteryBoxFacts>,

  // Derived from SHIPPING_POLICY.deliveryTime (2–4 weeks → 14–28 days).
  // TODO(owner): confirm this is door to door.
  leadTimeDays: {
    min: weeksToDays(SHIPPING_POLICY.deliveryTime.min),
    max: weeksToDays(SHIPPING_POLICY.deliveryTime.max),
  },
} as const;

export const whatsappUrl = (text?: string) =>
  `https://wa.me/${STORE.whatsappE164}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
