import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { withSharedCheckServer, createServer } from './lib/check-server.ts';
await mkdir(resolve('output/verification'), { recursive: true });
const directory = await mkdtemp(resolve('output/verification/c01-pool-'));
const file = join(directory, 'fixture.ts');
const moduleId = '/' + file.slice(resolve('.').length + 1);
const options = { configFile: false as const, logLevel: 'silent' as const, appType: 'custom' as const, server: { middlewareMode: true } };
try {
  await writeFile(file, 'export const value = 1;');
  let first;
  await withSharedCheckServer(async () => {
    const a = await createServer(options);
    first = await a.ssrLoadModule(moduleId);
    await a.close();
    const b = await createServer(options);
    assert.equal(await b.ssrLoadModule(moduleId), first, 'Los checks comparten la instancia cargada aunque cierre una cesión.');
    assert.equal(first.value, 1);
    await b.close();
  });
  await writeFile(file, 'export const value = 2;');
  await withSharedCheckServer(async () => {
    const server = await createServer(options);
    const second = await server.ssrLoadModule(moduleId);
    assert.notEqual(second, first);
    assert.equal(second.value, 2, 'Otra ronda lee las entradas nuevas, sin caché obsoleta.');
    await server.close();
  });
  console.log('OK: una carga compartida por ronda; cesiones y limpieza; entradas actualizadas entre rondas.');
} finally { await rm(directory, { recursive: true, force: true }); }
