import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-shirube-ui', import.meta.url)),
  publicDir: '../public',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  build: {
    assetsInlineLimit: 0,
    outDir: fileURLToPath(new URL('../dist/ui', import.meta.url)), emptyOutDir: true,
    rolldownOptions: { input: {
      inicio: fileURLToPath(new URL('index.html', import.meta.url)),
      galeria: fileURLToPath(new URL('galeria.html', import.meta.url)),
    } },
  },
});
