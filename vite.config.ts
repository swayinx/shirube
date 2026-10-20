import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ cacheDir: 'node_modules/.vite-shirube-app', plugins: [react()], build: { manifest: true, assetsInlineLimit: 0 } });
