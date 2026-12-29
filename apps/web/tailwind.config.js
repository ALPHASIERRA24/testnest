import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        petal: 'var(--tn-petal)',
        leaf: {
          DEFAULT: 'var(--tn-leaf)',
          foreground: 'var(--tn-white)',
        },
        lotus: 'var(--tn-lotus)',
        lime: {
          DEFAULT: 'var(--tn-lime)',
          light: 'var(--tn-lime-light)',
        },
        raspberry: {
          DEFAULT: 'var(--tn-raspberry)',
          light: 'var(--tn-raspberry-light)',
        },
        danger: 'var(--tn-error)',
        canvas: 'var(--tn-petal)',
        ink: 'var(--tn-ink)',
        muted: 'var(--tn-muted)',
        accent: {
          DEFAULT: 'var(--tn-leaf)',
          foreground: 'var(--tn-white)',
        },
        border: 'var(--tn-border)',
        surface: 'var(--tn-white)',
      },
      fontFamily: {
        serif: ['var(--tn-font)'],
        sans: ['var(--tn-font)'],
      },
      borderRadius: {
        card: '24px',
        control: '14px',
      },
      maxWidth: {
        content: '1120px',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
