/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        // Camadas de superfície (do fundo da página até elementos elevados)
        brand: {
          900: '#080B0E', // fundo da aplicação
          800: '#12171E', // cards, painéis, inputs, modais
          700: '#171D26', // hover / elementos elevados
          600: '#1F2933', // bordas fortes, divisores, avatares
        },
        // Texto sobre o botão primário branco
        ink: '#080B0E',
        // Acento ciano: foco e destaques. O CTA primário é branco (bg-white text-ink)
        accent: {
          DEFAULT: '#0EA5E9', // foco, links e destaques discretos
          hover: '#0284C7',
          muted: '#38BDF8', // links e ícones ativos sobre fundo escuro
          deep: '#1D6FA5', // balões de chat e selos com texto branco
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(0, 0, 0, 0.35)',
        overlay: '0 16px 40px -12px rgba(0, 0, 0, 0.6)',
      },
      // Animações de entrada (modal, dropdown e toast)
      keyframes: {
        pop: {
          '0%': { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        fade: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        pop: 'pop 0.2s ease-out',
        fade: 'fade 0.2s ease-out',
      },
    },
  },
  plugins: [],
}
