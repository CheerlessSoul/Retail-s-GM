import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    screens: {
      xs: '380px',
      ...defaultTheme.screens,
    },
    extend: {
      colors: {
        // Cohesive Merchant Forest-Emerald + Crisp Neutral Ink Palette
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#047857', // Primary Forest Green (4.5:1+ contrast with white text)
          700: '#065f46',
          800: '#064e3b',
          900: '#043d2e',
          950: '#022c22',
        },
        surface: {
          light: '#ffffff',
          canvas: '#f4f6f8',
          subtle: '#f8fafc',
          dark: '#131b24',
          darkCanvas: '#0b1117',
          darkElevated: '#1a2430',
        },
      },
      spacing: {
        '0.2': '0.125rem',
        '4.5': '1.125rem',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(15 23 42 / 0.04)',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
