/** Reads a colour set in src/index.css, so one class works in light and dark. */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // What each colour means:
        //   get  (coral)  something you learn, taught by them
        //   give (green)  something you teach them
        // Everything else is ink on paper.
        page: token('page'),
        paper: token('paper'),
        sunk: token('sunk'),
        muted: token('muted'),
        line: token('line'),
        edge: token('edge'),
        get: { DEFAULT: token('get'), on: token('on-get'), text: token('get-text'), soft: token('get-soft') },
        give: { DEFAULT: token('give'), on: token('on-give'), text: token('give-text'), soft: token('give-soft') },
        ink: { DEFAULT: token('ink'), 900: '#18231c', 950: '#0f1712' },

        // Older pages still use these names. The values follow the new palette
        // so nothing on those pages falls back to the old blue and purple.
        slate: {
          50: '#f5f8f4', 100: '#ebf1ea', 200: '#d6e0d7', 300: '#b7c5b9', 400: '#90a294',
          500: '#5f7165', 600: '#46564b', 700: '#324036', 800: '#233028', 900: '#18231c', 950: '#0f1712',
        },
        brand: {
          50: '#eef4ee', 100: '#dde9df', 200: '#c2d5c6', 300: '#a9c6b0', 400: '#8fb59a',
          500: '#4c7159', 600: '#2c4a38', 700: '#213a2b', 800: '#1a2e22', 900: '#15261c', 950: '#0f1b14',
        },
        violet: {
          50: '#eef4ee', 100: '#dde9df', 200: '#c2d5c6', 300: '#a9c6b0', 400: '#8fb59a',
          500: '#4c7159', 600: '#2c4a38', 700: '#213a2b', 800: '#1a2e22', 900: '#15261c', 950: '#0f1b14',
        },
        carmel: {
          50: '#fff1ec', 100: '#ffe2d8', 200: '#ffcab9', 300: '#ffab92', 400: '#ff8a6c',
          500: '#f2664a', 600: '#c2472d', 700: '#a03822', 800: '#7f2e1e', 900: '#66281c', 950: '#38130c',
        },
        emerald: {
          50: '#ebf5ee', 100: '#d4ebdb', 200: '#b0dabd', 300: '#8bd3a8', 400: '#57b581',
          500: '#2c9562', 600: '#1a7a4c', 700: '#146a44', 800: '#125134', 900: '#10432c', 950: '#07261a',
        },
        gold: {
          50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d', 400: '#fbbf24', 500: '#f59e0b',
          600: '#d97706', 700: '#b45309', 800: '#92400e', 900: '#78350f', 950: '#451a03',
        },
      },
      fontFamily: {
        sans: ['Gabarito', '"Gabarito Fallback"', 'system-ui', 'sans-serif'],
        display: ['Gabarito', '"Gabarito Fallback"', 'system-ui', 'sans-serif'],
      },
      // Gabarito is a heavy face. Its 900 is only right for posters.
      fontWeight: { black: '700' },
      borderRadius: { xl: '10px', '2xl': '12px', '3xl': '16px' },
      boxShadow: {
        card: 'none',
        'card-dark': 'none',
        'glow-brand': 'none',
        'glow-carmel': 'none',
        'glow-gold': 'none',
        lift: '0 12px 32px -12px rgb(15 23 18 / 0.35)',
      },
      maxWidth: { wrap: '1200px' },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        'pulse-ring': 'pulse-ring 1.6s cubic-bezier(0.2,0.6,0.4,1) infinite',
      },
    },
  },
  plugins: [],
}
