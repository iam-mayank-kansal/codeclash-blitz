/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cyberpunk palette
        cyber: {
          bg:       '#0a0a0f',
          surface:  '#12121a',
          border:   '#1e1e2e',
          blue:     '#00d4ff',
          blueDim:  '#0099bb',
          pink:     '#ff2d78',
          pinkDim:  '#cc2260',
          green:    '#00ff88',
          yellow:   '#ffe600',
          purple:   '#9b59ff',
          red:      '#ff2d2d',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'monospace'],
        display: ['Rajdhani', 'Orbitron', 'Inter', 'sans-serif'],
      },
      animation: {
        'glow-pulse':   'glowPulse 2s ease-in-out infinite',
        'slide-up':     'slideUp 0.3s ease-out',
        'shake':        'shake 0.4s ease-in-out',
        'scan':         'scan 3s linear infinite',
        'neon-flicker': 'neonFlicker 4s ease-in-out infinite',
        'float':        'float 3s ease-in-out infinite',
        'countdown':    'countdown 1s linear',
        'fire':         'fire 0.8s ease-in-out infinite alternate',
      },
      keyframes: {
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 5px currentColor, 0 0 10px currentColor' },
          '50%':      { boxShadow: '0 0 20px currentColor, 0 0 40px currentColor, 0 0 60px currentColor' },
        },
        slideUp: {
          from: { transform: 'translateY(20px)', opacity: '0' },
          to:   { transform: 'translateY(0)',    opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%':      { transform: 'translateX(-8px)' },
          '40%':      { transform: 'translateX(8px)' },
          '60%':      { transform: 'translateX(-5px)' },
          '80%':      { transform: 'translateX(5px)' },
        },
        scan: {
          from: { transform: 'translateY(-100%)' },
          to:   { transform: 'translateY(100vh)' },
        },
        neonFlicker: {
          '0%, 19%, 21%, 23%, 25%, 54%, 56%, 100%': { opacity: '1' },
          '20%, 24%, 55%': { opacity: '0.4' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        countdown: {
          from: { strokeDashoffset: '0' },
          to:   { strokeDashoffset: '283' },
        },
        fire: {
          from: { borderColor: '#ff2d78', boxShadow: '0 0 10px #ff2d78, 0 0 20px #ff2d78' },
          to:   { borderColor: '#ffe600', boxShadow: '0 0 20px #ffe600, 0 0 40px #ff2d78' },
        },
      },
      backgroundImage: {
        'cyber-grid':    "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2300d4ff' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        'gradient-cyber': 'linear-gradient(135deg, #0a0a0f 0%, #12121a 50%, #0a0a0f 100%)',
      },
    },
  },
  plugins: [],
};
