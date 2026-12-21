import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages (/portfolio/), a custom domain, or any static host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
    assetsInlineLimit: 2048,
  },
  server: { port: 5173, host: '127.0.0.1' },
});
