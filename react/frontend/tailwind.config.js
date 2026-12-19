/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Bleu Moov (couleur principale)
        primary: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#b6d6fb',
          300: '#86b9f2',
          400: '#4c93e3',
          500: '#1f73cf',
          600: '#005baa',
          700: '#004b8e',
          800: '#003d74',
          900: '#06305a',
          950: '#041d38',
        },
        // Orange Moov (accent)
        accent: {
          50: '#fff7ec',
          100: '#ffecd1',
          200: '#ffd5a1',
          300: '#ffb866',
          400: '#fd9a33',
          500: '#f28c00',
          600: '#d06e00',
          700: '#a65303',
          800: '#86420a',
          900: '#6e380c',
          950: '#3e1b03',
        },
        secondary: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#2e1065',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
