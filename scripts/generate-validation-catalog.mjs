#!/usr/bin/env node
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { extractValidationCatalog, hashValidationCatalogInputs, validationCatalogPath } from './lib/content-validation-catalog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputPath = path.join(root, validationCatalogPath);
const checkOnly = process.argv.includes('--check');

async function generate() {
  const before = await hashValidationCatalogInputs(root);
  const generatedArtifact = JSON.parse(await readFile(path.join(root, 'src/course/content-batches.generated.json'), 'utf8'));
  const lexiconPool = JSON.parse(await readFile(path.join(root, 'src/content/lexicon-pool.generated.json'), 'utf8'));
  const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
  let catalog;
  try {
    const module = await server.ssrLoadModule('/src/course/catalog.ts');
    catalog = extractValidationCatalog(module, generatedArtifact, lexiconPool);
  } finally {
    await server.close();
  }
  const after = await hashValidationCatalogInputs(root);
  if (JSON.stringify(before) !== JSON.stringify(after)) throw new Error('Las fuentes del catálogo cambiaron durante la generación; vuelve a ejecutarla.');
  return { schema: 1, inputHashes: before, catalog };
}

try {
  const artifact = await generate();
  const expected = `${JSON.stringify(artifact, null, 2)}\n`;
  if (checkOnly) {
    const actual = await readFile(outputPath, 'utf8').catch(error => error.code === 'ENOENT' ? '' : Promise.reject(error));
    if (actual !== expected) throw new Error(`${validationCatalogPath}: no coincide con el snapshot actual; ejecuta npm run generate:validation-catalog.`);
    process.stdout.write(`${validationCatalogPath}: vigente.\n`);
  } else {
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, expected);
    process.stdout.write(`${validationCatalogPath}: generado.\n`);
  }
} catch (error) {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exitCode = 1;
}
