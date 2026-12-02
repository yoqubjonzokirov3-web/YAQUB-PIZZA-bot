import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Referens dizayn: to'q qizil-bordo fon + oltin/sariq aksent
        brand: {
          950: '#140404',
          900: '#1E0707',
          800: '#2A0B0B',
          700: '#3A1010',
          600: '#4E1616',
          500: '#6B1D1D',
          400: '#8A2A22',
        },
        gold: {
          DEFAULT: '#FFB21E',
          300: '#FFD27A',
          400: '#FFC24D',
          500: '#FFB21E',
          600: '#F59E0B',
        },
        hot: {
          DEFAULT: '#FF4545',
          soft: '#FF6B5B',
        },
        cream: '#FFF4EA',
        muted: '#C9A79C',
      },
      fontFamily: {
        sans: ['var(--font-jakarta)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 10px 30px -10px rgba(255, 178, 30, 0.55)',
        card: '0 14px 34px -16px rgba(0, 0, 0, 0.75)',
        'inner-line': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
      },
      backgroundImage: {
        'brand-radial': 'radial-gradient(120% 70% at 50% -10%, #6B1D1D 0%, #2A0B0B 45%, #140404 100%)',
        'gold-gradient': 'linear-gradient(135deg, #FFC24D 0%, #FFB21E 45%, #F59E0B 100%)',
        'story-ring': 'conic-gradient(from 180deg, #FFB21E, #FF4545, #FFC24D, #FF6B5B, #FFB21E)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'pulse-ring': 'pulse-ring 1.6s cubic-bezier(0.2, 0.6, 0.4, 1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
