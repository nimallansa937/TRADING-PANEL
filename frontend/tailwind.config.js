/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'tv-bg-primary': '#131722',
        'tv-bg-secondary': '#1E222D',
        'tv-bg-tertiary': '#2A2E39',
        'tv-text-primary': '#D1D4DC',
        'tv-text-secondary': '#787B86',
        'tv-accent': '#2962FF',
        'tv-bullish': '#26A69A',
        'tv-bearish': '#EF5350',
      },
    },
  },
  plugins: [],
}
