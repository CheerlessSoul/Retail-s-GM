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
        // StoreDesk Official Palette: Primary Blue #2563EB + Deep Navy #0F172A
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB', // Primary Blue
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
          950: '#0F172A', // Deep Navy
        },
        accent: {
          emerald: '#10B981',
          violet: '#8B5CF6',
          amber: '#F59E0B',
        },
        surface: {
          light: '#FFFFFF',
          canvas: '#F8FAFC',
          subtle: '#EFF6FF',
          dark: '#111A2E',
          darkCanvas: '#0B1120',
          darkElevated: '#162238',
        },
      },
      spacing: {
        '0.2': '0.125rem',
        '4.5': '1.125rem',
        '5.5': '1.375rem',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(15 23 42 / 0.04)',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
