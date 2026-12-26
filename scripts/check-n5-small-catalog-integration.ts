import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const [payloadIndex, index, numbers, time, journeys, contentBatches, orderBaseline] = await Promise.all([
  read('src/course/lesson-payloads/index.json'),
  read('src/course/n5-small-catalog-metadata.json'), read('src/course/n5-numbers-prices-batch.json'), read('src/course/n5-time-agenda-batch.json'), read('src/course/n5-journeys-action-place-batch.json'),
  read('src/course/content-batches.generated.json'),
  read('scripts/fixtures/session-v1-order-baseline.json'),
]);
const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-n5-guardrails-vite-cache', logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
const runtimeCatalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
await server.close();
const sources = [numbers, time, journeys];
const expectedLessons = sources.flatMap(source => source.lessons);
const contentBatchSequence = contentBatches.units.flatMap(unit => [
  ...unit.lessons,
  `review.unit.${unit.id}`,
]);
const catalogPosition = new Map<string, number>(runtimeCatalog.lessons.map((lesson, position) => [lesson.id, position]));
assert.ok(runtimeCatalog.lessons.length >= 162 + contentBatchSequence.length, 'conserva el prefijo integrado y agrega dominios con sus repasos');
const baselineLessonIds = orderBaseline.catalog.lessonIds;
const assertBaselinePrefix = ids => assert.deepEqual(ids.slice(0, baselineLessonIds.length), baselineLessonIds, 'Session v1 conserva el prefijo histórico completo');
const runtimeLessonIds = runtimeCatalog.lessons.map(lesson => lesson.id);
assertBaselinePrefix(runtimeLessonIds);
assert.throws(() => assertBaselinePrefix([...baselineLessonIds.slice(0, 1), 'fixture.inserted.lesson', ...baselineLessonIds.slice(1)]), 'rechaza inserción en el prefijo histórico');
assert.throws(() => assertBaselinePrefix(baselineLessonIds.slice(1)), 'rechaza retirada del prefijo histórico');
assert.equal(catalogPosition.get('lesson.n4sf.past'), 142, 'el ID N4 final debe conservar su posición');
assert.ok(expectedLessons.every(lesson => (catalogPosition.get(lesson.id) ?? -1) >= 144), 'N5.05/N5.06 deben añadirse después del prefijo N4');
assert.deepEqual(sources.map(source => catalogPosition.get(`review.unit.${source.units[0].id}`)), [152,153,161], 'los IDs históricos conservan su orden; el repaso del paquete nuevo se anexa al final');
const baselinePositions = new Map<string, number>(baselineLessonIds.map((id, position) => [id, position]));
for (const id of contentBatchSequence) {
  const position = catalogPosition.get(id);
  assert.notEqual(position, undefined, `lección del lote presente: ${id}`);
  if (baselinePositions.has(id)) assert.equal(position, baselinePositions.get(id), `posición histórica preservada: ${id}`);
  else assert.ok((position ?? -1) >= baselineLessonIds.length, `lección nueva anexada tras el prefijo histórico: ${id}`);
}
const routeIds = index.learningPathLessonIds;
const assertRouteSequence = (ids, message) => {
  const start = routeIds.indexOf(ids[0]);
  assert.ok(start >= 0, `${message}: inicio ausente`);
  assert.deepEqual(routeIds.slice(start, start + ids.length), ids, message);
};
for (const source of sources) assertRouteSequence(source.lessons.map(lesson => lesson.id), `${source.units[0].id}: orden del recorrido`);
assertRouteSequence(['lesson.n5counter.n5-05-2','lesson.n5counter.n5-05-3','lesson.n5counter.n5-05-4','lesson.n5counter.n5-05-5'], 'contadores conservan su posición antes del paquete nuevo');
assert.deepEqual(routeIds.slice(-2), journeys.lessons.map(lesson => lesson.id), 'el recorrido general previo conserva su sufijo; el piloto queda fuera de esa lista editorial');

const manifestTasks: Array<Record<string, any>> = [];
const sha256 = async path => createHash('sha256').update(await readFile(path)).digest('hex');
for (const source of sources) for (const lesson of source.lessons) {
  const entry = payloadIndex.payloads[lesson.id];
  assert.ok(entry, `payload faltante: ${lesson.id}`);
  const payloadPath = `src/course/${entry.path.replace(/^\.\//u, '')}`;
  const payload = await read(payloadPath);
  const digest = createHash('sha256').update(await readFile(payloadPath)).digest('hex');
  assert.equal(digest, entry.sha256, `hash SHA-256 divergente: ${lesson.id}`);
  const sourceTasks = lesson.tasks;
  assert.equal(payload.tasks.length, sourceTasks.length, `${lesson.id}: tareas fuente/payload`);
  for (const task of sourceTasks) {
    const projected = payload.tasks.find(value => value.id === task.id);
    assert.ok(projected, `${lesson.id}: tarea ${task.id} ausente`);
    assert.deepEqual(projected.acceptedAnswers, task.acceptedAnswers, `${task.id}: respuesta/payload`);
    assert.equal(projected.mode, task.mode, `${task.id}: modo/payload`);
    const objective = sources.flatMap(value => value.objectives).find(value => value.id === task.objectiveId);
    assert.ok(objective, `${task.id}: objetivo ausente en fuente`);
    const indexObjective = runtimeCatalog.objectives.find(value => value.id === objective.id);
    assert.ok(indexObjective, `${objective.id}: objetivo ausente del catálogo síncrono`);
    const mergedDeps = [...objective.prerequisites, ...(objective.objectiveDependencies ?? []).map(objectiveId => ({ objectiveId }))];
    for (const dep of mergedDeps) assert.ok(indexObjective.prerequisites.some(value => value.objectiveId === dep.objectiveId), `${objective.id}: prerequisito no proyectado ${dep.objectiveId}`);
    manifestTasks.push({ editorialId: lesson.editorialId, lessonId: lesson.id, taskId: task.id, objectiveId: task.objectiveId, taughtBefore: (sources.flatMap(value => value.teachingPlans).find(value => value.lessonId === lesson.id)?.steps ?? []).flatMap(step => step.itemIds), answer: task.answer, mode: task.mode, responseSpec: task.responseSpec, canonicalPrerequisites: indexObjective.prerequisites.map(value => value.objectiveId) });
  }
}
for (const id of ['lesson.n5num.price-inquiry-response','lesson.n5num.price-compound-quantification']) {
  const lesson = expectedLessons.find(value => value.id === id);
  for (const task of lesson.tasks.filter(value => value.itemId.includes('price-answer'))) {
    const objective = runtimeCatalog.objectives.find(value => value.id === task.objectiveId);
    const expectedCardinal = task.itemId.includes('300yen') ? 'obj.pattern.n5num.cardinal-sanbyaku.written-structure-retrieval' : 'obj.pattern.n5num.cardinal-compound-2900.written-structure-retrieval';
    assert.ok(objective.prerequisites.some(value => value.objectiveId === expectedCardinal && value.relation === 'independent-recall'), `${task.id}: falta prerequisito cardinal observado`);
  }
}
const covers = JSON.parse(await readFile('src/course/cover-plan.json','utf8')).covers;
for (const targetId of ['ud.n5.numbers-prices','ud.n5.time-agenda','ud.n5.journeys-action-place',...expectedLessons.map(lesson => lesson.id)]) assert.ok(covers.some(value => value.targetId === targetId && value.status === 'pending'), `portada no pendiente: ${targetId}`);
const evidenceDir = '/tmp/shirube-n5-small-integrated-20261018';
await mkdir(evidenceDir, { recursive: true });
const manifest = {
  createdAt: new Date().toISOString(), timezone: 'America/Lima', prefix: { lessons: 144, sessionVersion: 1 },
  sources: await Promise.all(['src/course/n5-numbers-prices-batch.json','src/course/n5-time-agenda-batch.json'].map(async path => ({ path, sha256: await sha256(path) }))),
  projections: await Promise.all(['src/course/n5-small-catalog-metadata.json','src/course/lesson-payloads/catalog-index.json','src/course/unit-requirements.runtime.json','src/course/lesson-payloads/index.json','src/course/teaching-index.generated.json'].map(async path => ({ path, sha256: await sha256(path) }))),
  counts: { editorialIds: sources.reduce((sum, source) => sum + source.editorialIds.length, 0), units: sources.reduce((sum, source) => sum + source.units.length, 0), practiceLessons: expectedLessons.length, addedReviewLessons: sources.length, lessonDelta: expectedLessons.length + sources.length, totalRuntimeLessons: runtimeCatalog.lessons.length, tasks: manifestTasks.length, objectives: sources.reduce((sum, source) => sum + source.objectives.length, 0), reviews: sources.reduce((sum, source) => sum + source.units.length, 0), payloads: expectedLessons.length + sources.length },
  tasks: manifestTasks,
  covers: ['ud.n5.numbers-prices','ud.n5.time-agenda',...expectedLessons.map(lesson => lesson.id)].map(targetId => ({ targetId, status: 'pending-selection' })),
  limits: ['N5.05.2–.5/contadores y teléfonos diferidos','minutos, duración en minutos, fechas completas y ごろ diferidos','N5.09.5/.6, ruta を, に／へ productivo y medios fuera del paquete','kanji no evaluados','japanese review, media rights, final covers and publication pending','synthetic gates/QA do not establish human learning'],
};
await writeFile(`${evidenceDir}/catalog-map.json`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Integración N5 small: OK (${expectedLessons.length} lecciones source→catálogo→payload; N4 144/144 estable; ${manifestTasks.length} tareas enlazadas; respuestas/modos/prerrequisitos y hashes SHA-256).`);
