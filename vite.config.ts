import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export const courseShardOutput = { codeSplitting: { groups: [{
  name: (id: string) => {
    const part = id.match(/\/src\/course\/level-shards\/([^/]+)\.json$/u);
    return part ? `course-${part[1]}` : null;
  },
}] } };
export default defineConfig({ cacheDir: 'node_modules/.vite-shirube-app', plugins: [react()], build: { manifest: true, assetsInlineLimit: 0, rolldownOptions: { output: courseShardOutput } } });
