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
        bad: token('bad'),
        get: { DEFAULT: token('get'), on: token('on-get'), text: token('get-text'), soft: token('get-soft') },
        give: { DEFAULT: token('give'), on: token('on-give'), text: token('give-text'), soft: token('give-soft') },
        // 950 stays dark in both modes, for text on the light avatar colours.
        ink: { DEFAULT: token('ink'), 950: '#0f1712' },
      },
      fontFamily: {
        sans: ['Gabarito', '"Gabarito Fallback"', 'system-ui', 'sans-serif'],
      },
      borderRadius: { xl: '10px', '2xl': '12px', '3xl': '16px' },
      boxShadow: { lift: '0 12px 32px -12px rgb(15 23 18 / 0.35)' },
    },
  },
  plugins: [],
}
