import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // ── "Matchday Press" tokens — floodlit night + scoreboard green +
        // referee-card yellow/red. No luxury gold, no navy. ────────────────
        ink:   '#0A0C0B',
        steel: '#13201A',
        pitch: {
          DEFAULT: '#1E9D4B',
          light:   '#35C468',
          glow:    'rgba(30,157,75,0.32)',
        },
        gold: {
          DEFAULT: '#FFC933',
          light:   '#FFD866',
        },
        chalk: {
          DEFAULT: '#F4F1E6',
          dark:    '#E7E0C9',
        },
        flare: {
          DEFAULT: '#E8362B',
          hover:   '#C72A20',
          glow:    'rgba(232,54,43,0.28)',
        },
        muted: '#7C8580',

        // ── Legacy aliases (keep existing components working) ─────────────
        primary:   '#0A0C0B',
        secondary: '#13201A',
        elevated:  '#1B2C22',
        accent: {
          DEFAULT: '#1E9D4B',
          hover:   '#35C468',
        },
        cta: {
          DEFAULT: '#E8362B',
          hover:   '#C72A20',
        },
        border:  '#212924',
        success: '#1E9D4B',
        error:   '#E8362B',

        // ── Legacy brand shades (kept for any usage in admin) ─────────────
        brand: {
          50:  '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
      },
      fontFamily: {
        // ── Primary editorial fonts ───────────────────────────────────────
        sans:        ['var(--font-inter-tight)', 'system-ui', 'sans-serif'],
        display:     ['var(--font-playfair)', 'Georgia', 'serif'],
        playfair:    ['var(--font-playfair)', 'Georgia', 'serif'],
        mono:        ['var(--font-jetbrains)', 'monospace'],
        jetbrains:   ['var(--font-jetbrains)', 'monospace'],

        // ── Hebrew ────────────────────────────────────────────────────────
        heebo:       ['var(--font-heebo)', 'system-ui', 'sans-serif'],
        hebrew:      ['var(--font-heebo)', 'system-ui', 'sans-serif'],

        // ── Backward-compat alias ─────────────────────────────────────────
        montserrat:  ['var(--font-inter-tight)', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Editorial display scale
        'display-2xl': ['clamp(3.5rem, 10vw, 8rem)',   { lineHeight: '0.95', letterSpacing: '-0.04em' }],
        'display-xl':  ['clamp(2.5rem, 7vw, 5.5rem)',  { lineHeight: '1.0',  letterSpacing: '-0.03em' }],
        'display-lg':  ['clamp(2rem, 5vw, 3.5rem)',    { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'display-md':  ['clamp(1.5rem, 4vw, 2.5rem)',  { lineHeight: '1.1',  letterSpacing: '-0.02em' }],
        'display-sm':  ['clamp(1.25rem, 3vw, 1.875rem)',{ lineHeight: '1.2', letterSpacing: '-0.01em' }],
        // Utility
        'kicker':      ['0.6875rem', { lineHeight: '1', letterSpacing: '0.2em' }],
      },
      borderRadius: {
        card:   '12px',
        button: '8px',
        xl2:    '20px',
      },
      boxShadow: {
        subtle:      '0 1px 3px rgba(0,0,0,0.5), 0 1px 2px rgba(0,0,0,0.7)',
        medium:      '0 4px 16px rgba(0,0,0,0.6)',
        large:       '0 8px 32px rgba(0,0,0,0.7)',
        'glow-pitch': '0 0 24px rgba(30,157,75,0.4)',
        'glow-gold':  '0 0 24px rgba(255,201,51,0.3)',
        'glow-flare': '0 0 24px rgba(232,54,43,0.35)',
        // Legacy aliases
        glow:        '0 0 24px rgba(30,157,75,0.3)',
        'glow-cta':  '0 0 24px rgba(232,54,43,0.3)',
      },
      screens: {
        xs:  '420px',
        sm:  '640px',
        md:  '768px',
        lg:  '1024px',
        xl:  '1280px',
        '2xl': '1536px',
      },
      maxWidth: {
        layout: '1200px',
        prose:  '72ch',
      },
      animation: {
        'fade-in':       'fadeIn 0.4s ease-out',
        'slide-up':      'slideUp 0.4s ease-out',
        'word-reveal':   'wordReveal 0.6s cubic-bezier(0.22,1,0.36,1) both',
        'ticker-scroll': 'tickerScroll 25s linear infinite',
        'star-pop':      'starPop 0.4s ease-out both',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        wordReveal: {
          from: { clipPath: 'inset(0 0 100% 0)', transform: 'translateY(12px)', opacity: '0' },
          to:   { clipPath: 'inset(0 0 0% 0)',   transform: 'translateY(0)',    opacity: '1' },
        },
        tickerScroll: {
          '0%':   { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        starPop: {
          '0%':   { transform: 'scale(0.8)', opacity: '0' },
          '60%':  { transform: 'scale(1.15)' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
