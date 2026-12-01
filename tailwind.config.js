/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ec: {
          bg: '#1c1c1b',
          chrome: '#161615',
          surface: '#242326',
          panel: '#2a292e',
          line: '#363632',
          lineStrong: '#45453d',
          paper: '#efeee9',
          muted: '#aaa99f',
          purple: '#7350b9',
          lavender: '#bba2e9',
          lilac: '#d4c5e7',
        },
        krnl: {
          bg: '#1c1c1b',
          surface: '#242326',
          elevated: '#2a292e',
          border: '#363632',
          emerald: '#10B981',
          cyan: '#06B6D4',
          violet: '#7350b9',
          amber: '#F59E0B',
          rose: '#F43F5E',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['DM Mono', 'Cascadia Code', 'Consolas', 'monospace'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
