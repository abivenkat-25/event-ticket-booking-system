/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#1B1F3B',
        mist: '#EEF1F6',
        marigold: { DEFAULT: '#FFB400', dark: '#E09F00' },
        teal: { ticket: '#0E9F8E' },
        brick: '#D64545',
      },
    },
  },
  plugins: [],
};
