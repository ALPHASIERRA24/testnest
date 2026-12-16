import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F6F2',
        ink: '#121417',
        muted: '#5C626E',
        accent: {
          DEFAULT: 'var(--accent-primary)',
          foreground: '#FFFFFF',
        },
        border: '#E4E2DA',
        surface: '#FFFFFF',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
      },
      maxWidth: {
        content: '1120px',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
