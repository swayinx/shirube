import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer, type Plugin } from 'vite';

const sourceIndexId = '\0shirube:teaching-index-source-boundary';
const sourceMediaId = '\0shirube:media-catalog-source-boundary';

export async function createTemporarySsrServer(root: string, purpose: string, plugins: Plugin[] = []) {
  const cacheDir = await mkdtemp(join(tmpdir(), `shirube-${purpose}-vite-`));
  let server;
  try {
    server = await createServer({
      root,
      configFile: false,
      cacheDir,
      envDir: false,
      logLevel: 'silent',
      appType: 'custom',
      plugins,
      server: { middlewareMode: true, watch: null, hmr: false },
    });
  } catch (error) {
    await rm(cacheDir, { recursive: true, force: true });
    throw error;
  }
  return {
    server,
    async close() {
      try { await server.close(); }
      finally { await rm(cacheDir, { recursive: true, force: true }); }
    },
  };
}

/** Loads authored teaching and media sources without depending on generated shards. */
export async function createTeachingSourceServer(root, purpose) {
  const teachingPath = resolve(root, 'src/course/teaching.ts');
  const mediaPath = resolve(root, 'src/course/media.ts');
  const mediaCatalogPath = resolve(root, 'src/course/media-catalog.json');
  const resolvedBoundaries = new Set();
  const boundaryPlugin: Plugin = {
    name: 'shirube-teaching-source-boundary',
    enforce: 'pre',
    resolveId(id, importer) {
      if (id === './teaching-index' && importer?.split('?')[0] === teachingPath) {
        resolvedBoundaries.add('teaching-index');
        return sourceIndexId;
      }
      if (id === './course-shards' && importer?.split('?')[0] === mediaPath) {
        resolvedBoundaries.add('media-catalog');
        return sourceMediaId;
      }
      return null;
    },
    load(id) {
      if (id === sourceIndexId) return `export function teachingPublicationIssuesFromIndex() { throw new Error('Source generation cannot read the generated teaching index.'); }`;
      if (id === sourceMediaId) return `import mediaIndex from ${JSON.stringify(mediaCatalogPath)}; export { mediaIndex };`;
      return null;
    },
  };
  const temporary = await createTemporarySsrServer(root, purpose, [boundaryPlugin]);
  return {
    ...temporary,
    assertSourceBoundary() {
      for (const boundary of ['teaching-index', 'media-catalog']) {
        if (!resolvedBoundaries.has(boundary)) throw new Error(`Teaching source boundary was not applied: ${boundary}.`);
      }
    },
  };
}
