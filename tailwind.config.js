/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./design_assist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['IBM Plex Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        'brand-blue': '#0E285C',
        'brand-blue-light': '#1a4082',
        'brand-green': '#10b981',
        'brand-yellow': '#FFD700',
        'brand-orange': '#fb923c',
        'light-gray': '#f6f8fb',
        'card-bg': '#ffffff',
        'neutral-soft': '#f9fafb',
      },
    },
  },
  safelist: [
    'min-w-0',
    'flex-wrap',
    'w-full',
    'sm:w-auto',
    'truncate',
    'break-words',
    'max-w-full',
    'flex-1',
    'sm:flex-none',
    'sm:whitespace-nowrap'
  ],
  plugins: [],
}
