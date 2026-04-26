/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'serif']
      },
      colors: {
        brand: {
          50: '#fff1ee',
          100: '#ffe4dd',
          200: '#ffc9bd',
          300: '#ffae9a',
          400: '#ff8f74',
          500: '#ff6b4f',
          600: '#f04f32',
          700: '#c83b22',
          800: '#9f2e18',
          900: '#7e2514'
        },
        ink: '#0f172a',
        mist: '#f5f2eb',
        sand: '#ece3d3'
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.10)',
        lift: '0 25px 80px rgba(15, 23, 42, 0.16)'
      },
      backgroundImage: {
        'hero-surface':
          'radial-gradient(circle at top left, rgba(255,107,79,0.22), transparent 30%), radial-gradient(circle at top right, rgba(14,165,233,0.18), transparent 25%), linear-gradient(180deg, #fffdf9 0%, #f7f1e7 100%)'
      },
      keyframes: {
        floaty: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' }
        }
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite'
      }
    }
  },
  plugins: []
};
