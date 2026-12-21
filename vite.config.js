import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// The ASCII boot screen has to start before the main bundle downloads, so it is inlined into the page
// instead of being bundled. Edit it in src/loader/ascii-loader.js.
function inlineLoader() {
  const file = fileURLToPath(new URL('./src/loader/ascii-loader.js', import.meta.url));
  return {
    name: 'inline-ascii-loader',
    transformIndexHtml(html) {
      const code = readFileSync(file, 'utf8').replace(/<\/script/gi, '<\\/script');
      return html.replace(/<!-- ascii-loader:[^>]*-->/, () => `<script>\n${code}</script>`);
    },
    // it isn't a module, so Vite can't hot-swap it: reload the page when it changes
    configureServer(server) {
      server.watcher.add(file);
      server.watcher.on('change', (changed) => {
        if (path.relative(file, changed) === '') server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

// Relative base so the build works on GitHub Pages (/portfolio/), a custom domain, or any static host.
export default defineConfig({
  base: './',
  plugins: [inlineLoader()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
    assetsInlineLimit: 2048,
  },
  server: { port: 5173, host: '127.0.0.1' },
});
