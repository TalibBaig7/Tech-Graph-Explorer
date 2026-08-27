/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#17212B',
        paper: '#F3F5F6',
        surface: '#FFFFFF',
        muted: '#55636F',
        border: '#D7DEE1',
        accent: {
          DEFAULT: '#0E7C7B',
          strong: '#095958',
          tint: '#DCEFEE',
        },
        warn: {
          DEFAULT: '#A6631F',
          bg: '#FBF0E2',
        },
        danger: {
          DEFAULT: '#B0402F',
          bg: '#FAE9E5',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xl: '12px',
      },
    },
  },
  plugins: [],
};
