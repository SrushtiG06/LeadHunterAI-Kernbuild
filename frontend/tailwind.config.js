/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        smoke: { DEFAULT: '#3E2C23', dark: '#21160F', light: '#5C4337' },      // smoked mocha
        champagne: { DEFAULT: '#E9D3A6', light: '#FAF0DC' },                    // champagne gold
        burnt: { DEFAULT: '#C1621B', light: '#E58A3D', dark: '#8E440F' },       // burnt amber
      },
      keyframes: {
        rise: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'none' } },
        grow: { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        pop: { '0%': { transform: 'scale(.96)' }, '60%': { transform: 'scale(1.02)' }, '100%': { transform: 'scale(1)' } },
        blink: { '50%': { opacity: '0' } },
        drift: { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
        float: { '0%,100%': { transform: 'translate(0,0) scale(1)' }, '50%': { transform: 'translate(60px,40px) scale(1.08)' } },
        wave: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        scan: { from: { transform: 'translateY(-100%)' }, to: { transform: 'translateY(400%)' } },
        'pulse-ring': { '0%': { transform: 'scale(1)', opacity: '.6' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
      },
      animation: {
        rise: 'rise .5s cubic-bezier(.2,.7,.2,1) both',
        grow: 'grow .9s cubic-bezier(.2,.7,.2,1) both',
        pop: 'pop .35s ease-out',
        blink: 'blink 1s step-end infinite',
        drift: 'drift 24s ease-in-out infinite',
        float: 'float 18s ease-in-out infinite',
        wave: 'wave 60s linear infinite',
        scan: 'scan 1.8s linear infinite',
        'pulse-ring': 'pulse-ring 3s ease-out infinite',
      },
      fontFamily: { sans: ['Poppins', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
