import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          primary: 'var(--bg-cream-primary)',
          soft: 'var(--bg-cream-soft)',
          card: 'var(--bg-surface-card-light)',
          text: 'var(--text-cream-primary)',
          secondary: 'var(--text-cream-secondary)',
          muted: 'var(--text-cream-muted)',
        },
        espresso: {
          deep: 'var(--bg-espresso-deep)',
          card: 'var(--bg-espresso-card)',
          elevated: 'var(--bg-espresso-elevated)',
          primary: 'var(--text-espresso-primary)',
          secondary: 'var(--text-espresso-secondary)',
          muted: 'var(--text-espresso-muted)',
        },
        accent: {
          cocoa: 'var(--accent-cocoa-cta)',
          gold: 'var(--accent-gold-warm)',
          berry: 'var(--accent-berry-rose)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        script: ['var(--font-script)'],
      },
      boxShadow: {
        'pill-float': 'var(--shadow-pill-float)',
        'card-subtle': 'var(--shadow-card-subtle)',
      },
      borderRadius: {
        arch: '999px 999px 20px 20px',
        'arch-sm': '105px 105px 20px 20px',
      },
      maxWidth: {
        editorial: '1280px',
      },
      transitionTimingFunction: {
        luxury: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
} satisfies Config;
