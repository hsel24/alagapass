const { md, lg } = require('./lib/breakpoints.json');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: { md: `${md}px`, lg: `${lg}px` },
      fontFamily: {
        display: ['Nunito_900Black', 'system-ui', 'sans-serif'],
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        cream: '#fffdf8', sand: '#fff0d5', 'teal-deep': '#073c39',
        'mint-soft': '#def6ec', 'coral-warm': '#ff866b',
        brand: { DEFAULT: '#087568', dark: '#075449' },
        surface: { DEFAULT: '#ffffff', muted: '#f3f7f5', line: '#dce8e4' },
        ink: { DEFAULT: '#0b3434', muted: '#475d62' },
        accent: { gold: '#ffbd45', peach: '#ffe3d9' },
        status: { active: '#09604b', soon: '#814309', overdue: '#982f36', unknown: '#445567' },
      },
    },
  },
  presets: [require('nativewind/preset')],
};
