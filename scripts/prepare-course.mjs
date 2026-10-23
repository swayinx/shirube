import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Orden de dependencias: fuentes/metadatos → contenido → enseñanza/payloads → índices/UI.
export const generators = [
  'curriculum.mjs', 'generate-f12-catalog-metadata.mjs',
  'generate-n4-catalog-metadata.mjs', 'generate-n5-small-catalog-metadata.mjs',
  'generate-n5-runtime.mjs', 'generate-text-runtime.mjs',
  'build-content-batches.mjs', 'generate-teaching-runtime.mjs',
  'generate-lesson-payloads.mjs', 'generate-level-shards.mjs', 'generate-tabler-css.mjs', 'generate-validation-catalog.mjs',
];
const root = fileURLToPath(new URL('..', import.meta.url));
for (const script of generators) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
