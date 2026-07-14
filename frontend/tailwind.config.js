/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae2fd',
          300: '#7ccbfa',
          400: '#38b0f6',
          500: '#0ea0eb',
          600: '#027bc2',
          700: '#03629e',
          800: '#075382',
          900: '#0c466e',
          950: '#082f4d',
        },
      },
    },
  },
  plugins: [],
}
