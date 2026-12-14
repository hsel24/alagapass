const surfaces = require('./lib/surfaces.json');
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
        ...surfaces, cream: '#fffaf2', sand: '#fff0d5', 'teal-deep': '#073c39',
        'mint-soft': '#def6ec', 'coral-warm': '#ff866b',
        brand: { DEFAULT: '#087568', dark: '#075449' },
        surface: { DEFAULT: '#ffffff', muted: surfaces.sage, line: '#d5e2dd' },
        ink: { DEFAULT: '#0b3434', muted: '#475d62' },
        accent: { gold: '#ffbd45', peach: '#ffe3d9' },
        status: { active: '#09604b', soon: '#814309', overdue: '#982f36', unknown: '#445567' },
      },
    },
  },
  presets: [require('nativewind/preset')],
};
