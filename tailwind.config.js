/** @type {import('tailwindcss').Config} */
export default {
  // index.html usa class="dark" no <html>; sem isto o Tailwind seguiria
  // prefers-color-scheme e variantes dark: divergiriam do tema fixo.
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#09090b',
          800: '#111114',
          700: '#18181b',
          600: '#222227',
        },
        brand: {
          purple: '#6d28d9',
          lightPurple: '#7c3aed',
        }
      }
    },
  },
  plugins: [],
}