import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    // Square corners. `rounded-full` only for count dots and radio dots.
    borderRadius: {
      none: '0',
      DEFAULT: '0',
      full: '9999px',
    },
    boxShadow: {
      none: 'none',
    },
    extend: {
      // Role tokens (values live in globals.css :root). Default Tailwind colours stay for admin.
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        text: {
          DEFAULT: 'var(--text)',
          muted: 'var(--text-muted)',
        },
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
        },
        inverse: 'var(--inverse)',
        'on-inverse': 'var(--on-inverse)',
        link: 'var(--link)',
        error: 'var(--error)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'monospace'], // admin only
      },
      screens: {
        xs: '420px',
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
      maxWidth: {
        layout: '1280px',
        prose: '72ch',
      },
    },
  },
  plugins: [],
};

export default config;
