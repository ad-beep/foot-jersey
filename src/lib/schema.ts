/**
 * JSON-LD schema builders for FootJersey.
 * Import these and pass the result to <JsonLd schema={...} /> or inject directly.
 */

import { STORE } from '@/config/store';
import { SITE_URL, SITE_NAME } from './constants';

// ── Organization + LocalBusiness ─────────────────────────────────────────────
export function organizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'OnlineStore'],
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        legalName: 'FootJersey',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/favicon.svg`,
          width: 512,
          height: 512,
        },
        image: `${SITE_URL}/favicon.svg`,
        alternateName: ['Foot Jersey', 'shopfootjersey.com'],
        description:
          'FootJersey is an Israeli online shop for football shirts: about 850 club, national-team, retro and kids shirts from every major league, made to order and shipped anywhere in Israel in 2–4 weeks. Card and PayPal payments run on PayPal secure checkout; Bit is also accepted. Faulty items are replaced free of charge. Site and support in Hebrew and English.',
        slogan: 'Football shirts from every league, shipped across Israel',
        knowsLanguage: ['he', 'en'],
        currenciesAccepted: 'ILS',
        paymentAccepted: ['Credit card', 'PayPal', 'Bit'],
        foundingDate: '2023',
        address: {
          '@type': 'PostalAddress',
          addressCountry: 'IL',
          addressLocality: 'Israel',
        },
        areaServed: {
          '@type': 'Country',
          name: 'Israel',
        },
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer service',
            ...(STORE.phoneDisplay ? { telephone: `+${STORE.whatsappE164}` } : {}),
            availableLanguage: ['Hebrew', 'English'],
            areaServed: 'IL',
          },
        ],
        sameAs: [STORE.instagram, STORE.tiktok, `https://wa.me/${STORE.whatsappE164}`].filter(Boolean),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: 'High-quality football shirts shipped across Israel. Clubs, nations, retro and kids.',
        publisher: { '@id': `${SITE_URL}/#organization` },
        inLanguage: ['en', 'he'],
        potentialAction: [
          {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${SITE_URL}/en/discover?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        ],
      },
    ],
  };
}

// ── FAQ Page ─────────────────────────────────────────────────────────────────
export interface FaqItem {
  question: string;
  answer: string;
}

export function faqPageSchema(items: FaqItem[], pageUrl?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': pageUrl ? `${pageUrl}#faq` : undefined,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

// ── Product ───────────────────────────────────────────────────────────────────
export interface ProductSchemaInput {
  id: string;
  name: string;
  description?: string;
  imageUrl: string;
  additionalImages?: string[];
  price: number;
  currency?: string;
  sku?: string;
  inStock?: boolean;
  league?: string;
  type?: string;
  season?: string;
  brand?: string;
  reviewCount?: number;
  ratingValue?: number;
  url: string;
}

export function productSchema(p: ProductSchemaInput) {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${p.url}#product`,
    name: p.name,
    description: p.description || `${p.name}, football shirt. ${p.league ? `League: ${p.league}.` : ''} ${p.season ? `Season: ${p.season}.` : ''} Ships to Israel.`,
    image: [p.imageUrl, ...(p.additionalImages || [])].filter(Boolean),
    sku: p.sku || p.id,
    brand: {
      '@type': 'Brand',
      name: p.brand || 'FootJersey',
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: p.currency || 'ILS',
      price: p.price,
      priceValidUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      availability: p.inStock !== false
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: p.url,
      seller: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: SITE_URL,
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          currency: 'ILS',
          value: '15',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IL',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 3,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 13,
            maxValue: 25,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
        merchantReturnDays: 0,
        applicableCountry: 'IL',
      },
    },
  };

  // Add aggregate rating if we have data
  if (p.reviewCount && p.ratingValue) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: p.ratingValue,
      reviewCount: p.reviewCount,
      bestRating: '5',
      worstRating: '1',
    };
  }

  return schema;
}

// ── Breadcrumb ────────────────────────────────────────────────────────────────
export interface BreadcrumbItem {
  name: string;
  href: string;
}

export function breadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.href.startsWith('http') ? item.href : `${SITE_URL}${item.href}`,
    })),
  };
}

// ── Collection / Category ─────────────────────────────────────────────────────
export function collectionSchema(name: string, description: string, url: string, itemCount?: number) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: url.startsWith('http') ? url : `${SITE_URL}${url}`,
    publisher: { '@id': `${SITE_URL}/#organization` },
    ...(itemCount !== undefined && {
      numberOfItems: itemCount,
    }),
  };
}

// ── Review / Testimonial ──────────────────────────────────────────────────────
export interface ReviewInput {
  author: string;
  reviewBody: string;
  ratingValue: number;
  datePublished?: string;
}

export function reviewSchema(
  itemName: string,
  itemUrl: string,
  reviews: ReviewInput[],
  aggregateRating?: { ratingValue: number; reviewCount: number },
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: itemName,
    url: itemUrl.startsWith('http') ? itemUrl : `${SITE_URL}${itemUrl}`,
    ...(aggregateRating && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: aggregateRating.ratingValue,
        reviewCount: aggregateRating.reviewCount,
        bestRating: '5',
        worstRating: '1',
      },
    }),
    review: reviews.map((r) => ({
      '@type': 'Review',
      author: {
        '@type': 'Person',
        name: r.author,
      },
      reviewBody: r.reviewBody,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: r.ratingValue,
        bestRating: '5',
        worstRating: '1',
      },
      datePublished: r.datePublished || new Date().toISOString().split('T')[0],
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
    })),
  };
}

// ── Local Business (for Contact / About pages) ────────────────────────────────
export function localBusinessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': `${SITE_URL}/#store`,
    name: SITE_NAME,
    description: 'Israeli online shop for football shirts from every league. Made to order, delivered anywhere in Israel in 2–4 weeks. Secure card and PayPal checkout, or Bit.',
    url: SITE_URL,
    ...(STORE.phoneDisplay ? { telephone: `+${STORE.whatsappE164}` } : {}),
    ...(STORE.email ? { email: STORE.email } : {}),
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IL',
      addressLocality: 'Israel',
    },
    currenciesAccepted: 'ILS',
    paymentAccepted: 'Bit, PayPal, Credit Card',
    priceRange: '₪90-₪170',
    image: `${SITE_URL}/favicon.svg`,
    sameAs: [
      'https://www.instagram.com/foot_jersey4',
      'https://www.tiktok.com/@foot.jerseys4',
    ],
  };
}
