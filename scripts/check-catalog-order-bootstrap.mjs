import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';

const sourceRoot = resolve(process.cwd());
const baseline = JSON.parse(await readFile('scripts/fixtures/session-v1-order-baseline.json', 'utf8'));
const currentOrder = JSON.parse(await readFile('src/course/catalog-order.json', 'utf8'));
assert.equal(currentOrder.baselineCommit, baseline.source.commit);
for (const key of ['itemIds', 'objectiveIds', 'lessonIds']) {
  assert.deepEqual(currentOrder[key].slice(0, baseline.catalog[key].length), baseline.catalog[key], `${key} debe conservar el baseline exacto.`);
}
const appendedLessonIndex = baseline.catalog.lessonIds.length;
const appendedLessons = currentOrder.lessonIds.slice(appendedLessonIndex).filter(id => id.startsWith('batch.')).slice(0, 2);
assert.equal(appendedLessons.length, 2, 'La fixture necesita dos lecciones nuevas anexadas para alterar su orden en aislamiento.');
assert.deepEqual(currentOrder.lessonIds.slice(appendedLessonIndex, appendedLessonIndex + 2), appendedLessons);
const swappedLessons = [...appendedLessons].reverse();

const temporaryRoot = await mkdtemp(join(tmpdir(), 'shirube-catalog-order-bootstrap-'));
const isolatedRoot = join(temporaryRoot, 'worktree');
try {
  const excluded = new Set(['.git', 'node_modules', 'dist', 'coverage', 'output']);
  await cp(sourceRoot, isolatedRoot, {
    recursive: true,
    filter(source) {
      const path = relative(sourceRoot, source);
      return !path || !path.split(sep).some(part => excluded.has(part));
    },
  });
  const dependencies = join(sourceRoot, 'node_modules');
  if (!(await stat(dependencies).catch(() => null))?.isDirectory()) throw new Error('Instala dependencias en este worktree antes de ejecutar el bootstrap aislado.');
  await symlink(dependencies, join(isolatedRoot, 'node_modules'), 'dir');

  const isolatedOrderPath = join(isolatedRoot, 'src/course/catalog-order.json');
  const isolatedOrder = JSON.parse(await readFile(isolatedOrderPath, 'utf8'));
  [isolatedOrder.lessonIds[appendedLessonIndex], isolatedOrder.lessonIds[appendedLessonIndex + 1]] = swappedLessons;
  await writeFile(isolatedOrderPath, `${JSON.stringify(isolatedOrder, null, 2)}\n`);

  const run = (script, args = []) => {
    process.stdout.write(`> node ${script}${args.length ? ` ${args.join(' ')}` : ''}\n`);
    const result = spawnSync(process.execPath, [script, ...args], { cwd: isolatedRoot, stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`${script} terminó con estado ${result.status ?? result.signal}.`);
  };

  run('scripts/curriculum.mjs');
  run('scripts/generate-f12-catalog-metadata.mjs');
  run('scripts/generate-n4-catalog-metadata.mjs');
  run('scripts/generate-n5-small-catalog-metadata.mjs');
  run('scripts/generate-n5-runtime.mjs');
  run('scripts/generate-text-runtime.mjs');
  run('scripts/build-content-batches.mjs', ['--self-check']);

  const staleDerived = [
    'src/course/teaching-index.generated.json',
    'src/course/media-runtime.json',
    'src/course/catalog-sources.json',
    'src/course/unit-requirements.runtime.json',
    'src/course/lesson-payloads/catalog-index.json',
    'src/course/lesson-payloads/index.json',
    'src/course/level-shards/manifest.json',
    ...['F', 'N5', 'N4', 'N3', 'N2', 'N1'].map(level => `src/course/level-shards/${level}.json`),
  ];
  for (const relativePath of staleDerived) await writeFile(join(isolatedRoot, relativePath), 'stale bootstrap derivative\n');
  for (const name of await readdir(join(isolatedRoot, 'src/course/lesson-payloads'))) {
    if (name.endsWith('.json') && !['catalog-index.json', 'index.json'].includes(name)) {
      await writeFile(join(isolatedRoot, 'src/course/lesson-payloads', name), 'stale bootstrap derivative\n');
    }
  }

  run('scripts/generate-teaching-runtime.mjs');
  run('scripts/generate-lesson-payloads.mjs');
  run('scripts/generate-level-shards.mjs');
  run('scripts/check-lesson-payloads.mjs');
  run('scripts/check-review-session.mjs');

  const rebuiltOrder = JSON.parse(await readFile(join(isolatedRoot, 'src/course/catalog-order.json'), 'utf8'));
  assert.deepEqual(rebuiltOrder.lessonIds.slice(0, baseline.catalog.lessonIds.length), baseline.catalog.lessonIds);
  assert.deepEqual(rebuiltOrder.lessonIds.slice(appendedLessonIndex, appendedLessonIndex + 2), swappedLessons);
  process.stdout.write(`OK: bootstrap aislado con ${baseline.catalog.lessonIds.length} IDs Session v1 intactos; orden añadido distinto=${swappedLessons.join(', ')}; catálogo, tareas, payloads, shards y sesión reconstruidos desde fuentes.\n`);
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}
