/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#f7f3fe', 100: '#ede5fb', 200: '#dbcaf6', 300: '#c2a5ee', 400: '#a176e0', 500: '#8049cf', 600: '#6a32b8', 700: '#57269a', 800: '#451e7a', 900: '#31155a', 950: '#1f0c3d' },
        lav: { 50: '#faf8fe', 100: '#f4f0fb', 200: '#ebe4f7' }
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']
      },
      boxShadow: { card: '0 1px 2px rgba(49,21,90,.06), 0 8px 24px -12px rgba(49,21,90,.18)' }
    }
  },
  plugins: []
};
