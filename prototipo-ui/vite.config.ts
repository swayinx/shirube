import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { courseShardOutput } from '../vite.config';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.vite-shirube-ui', import.meta.url)),
  publicDir: '../public',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5174, strictPort: true },
  build: {
    manifest: true,
    assetsInlineLimit: 0,
    outDir: fileURLToPath(new URL('../dist/ui', import.meta.url)), emptyOutDir: true,
    rolldownOptions: { output: courseShardOutput, input: {
      inicio: fileURLToPath(new URL('index.html', import.meta.url)),
    } },
  },
});
