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
        // Store desk Deep Forest-Teal + Desk Emerald Brand Scale
        brand: {
          50: '#effcf4',
          100: '#ddf9e8',
          200: '#b4f1ce',
          300: '#7ae2a9',
          400: '#39c97b',
          500: '#22a861', // Fresh Desk Emerald
          600: '#16854d', // High-contrast Primary Action Emerald
          700: '#0f5e42',
          800: '#0b4236', // Deep Store Teal
          900: '#072e26',
          950: '#041f19',
        },
        surface: {
          light: '#ffffff',
          canvas: '#eef4f0',
          subtle: '#f5faf7',
          dark: '#0e201b',
          darkCanvas: '#071512',
          darkElevated: '#132a24',
        },
      },
      spacing: {
        '0.2': '0.125rem',
        '4.5': '1.125rem',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(7 46 38 / 0.05)',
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
