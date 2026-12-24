/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#EEF3F9',
          100: '#D8E3F0',
          200: '#B3C7DE',
          300: '#7F9FC4',
          400: '#4A6F9E',
          500: '#2C4E7A',
          600: '#1E3D63',
          700: '#172F4C',
          800: '#142B4A',
          900: '#101F36',
          950: '#0A1526',
        },
        sky: {
          50: '#F0F8FD',
          100: '#DCEDF9',
          200: '#B9DBF3',
          300: '#8FC3E9',
          400: '#69B7E8',
          500: '#4AA0D6',
          600: '#3682B8',
          700: '#2D6996',
          800: '#285775',
          900: '#254962',
        },
        cream: {
          50: '#FDFCF9',
          100: '#F7F5EF',
          200: '#EFEBE0',
          300: '#E3DCC9',
        },
      },
      fontFamily: {
        arabic: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        display: ['Cairo', '"IBM Plex Sans Arabic"', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-up': 'fadeUp 0.6s ease-out',
        'float-slow': 'floatSlow 7s ease-in-out infinite',
        'float-slower': 'floatSlow 10s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
      },
    },
  },
  plugins: [],
};
