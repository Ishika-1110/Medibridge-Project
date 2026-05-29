/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
      },
      colors: {
        surface: '#f8faf9',
        'surface-container-low': '#f2f4f3',
        'surface-container-lowest': '#ffffff',
        'surface-container-high': '#e6e9e8',
        'surface-container-highest': '#e1e3e2',
        primary: '#006c4d',
        'primary-container': '#3EB489',
        'primary-fixed': '#86f8c8',
        'on-surface': '#191c1c',
        'on-surface-variant': '#3d4943',
        'outline-variant': '#bccac1',
        'surface-tint': '#006c4d',
        'secondary-container': '#cee9dd',
        'on-secondary-container': '#516960',
        'secondary-fixed': '#cee9dd',
        'error-container': '#ffdad6',
        tertiary: '#356668',
      },
      boxShadow: {
        'ethereal': '0 4px 40px rgba(25, 28, 28, 0.04)',
        'ethereal-hover': '0 8px 50px rgba(25, 28, 28, 0.06)',
      },
    },
  },
  plugins: [],
}
