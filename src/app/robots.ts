import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/constants';

// Private and non-content paths. Repeated in every group: a crawler follows only
// the most specific group that names it, so named AI bots would otherwise skip
// the '*' rules.
const PRIVATE = [
  '/admin/',
  '/api/',
  ...['en', 'he'].flatMap((l) =>
    ['profile', 'cart', 'favorites', 'order-confirmed', 'auth', 'forgot-password'].map((p) => `/${l}/${p}`),
  ),
];

// AI crawlers, named explicitly so FootJersey can appear in AI answers
// (ChatGPT, Claude, Gemini, Perplexity, Apple, Meta, Amazon…).
const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'anthropic-ai',
  'Google-Extended',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot',
  'Applebot-Extended',
  'Amazonbot',
  'Meta-ExternalAgent',
  'CCBot',
  'YouBot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      ...AI_BOTS.map((userAgent) => ({ userAgent, allow: '/', disallow: PRIVATE })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
