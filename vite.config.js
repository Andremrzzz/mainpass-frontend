import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  base: '/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    minify: true,
    cssMinify: true,
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      transform:
        mode === 'production'
          ? {
              drop: ['console', 'debugger'],
              legalComments: 'none',
            }
          : undefined,
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
}));