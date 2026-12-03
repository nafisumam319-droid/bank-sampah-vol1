/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { brand: { DEFAULT: '#2E7D5B', dark: '#256649', light: '#E3F1EA' } },
    },
  },
  plugins: [],
};
