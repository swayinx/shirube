import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const data = JSON.parse(await readFile(new URL('../src/course/n5-counters-batch.json', import.meta.url), 'utf8'));
const editorialIds = ['N5.05.2', 'N5.05.3', 'N5.05.4', 'N5.05.5'];
assert.deepEqual(data.editorialIds, editorialIds);
assert.equal(data.tasks.length, 15);
assert.equal(data.coverage.length, 15);
assert.equal(new Set(data.coverage.map(row => row.objectiveId)).size, 14, 'さんぼん duplicado comparte un objetivo; no acredita dos dominios');
assert.equal(data.contract.historicalLessonCount, 110);
assert.equal(data.contract.sessionVersion, 1);
assert.equal(data.contract.appendOnly, true);
assert.ok(data.integrationDecision.includes('mismo objetivo'));
assert.ok(data.scope.excluded.some(value => value.includes('～個') && value.includes('～回')));
assert.ok(data.exclusions.some(value => value.includes('はたち')));
assert.ok(data.exclusions.some(value => value.includes('respuestas dobles')));
const tasks = new Map<string, Record<string, any>>(data.tasks.map(task => [task.id, task]));
assert.equal(tasks.size, 15, 'IDs de tarea únicos');
const taskIds = new Set<string>();
for (const row of data.coverage) {
  assert.ok(editorialIds.includes(row.editorialId));
  assert.equal(row.modality, 'written-production');
  assert.equal(row.taskIds.length, 1, 'tarea atómica');
  assert.equal(row.teaching.kind, 'explanation');
  const task = tasks.get(row.taskIds[0]);
  assert.ok(task);
  assert.ok(!taskIds.has(task.id), `tarea puntuable dos veces: ${task.id}`);
  taskIds.add(task.id);
  assert.equal(task.itemId, row.itemId);
  assert.equal(task.objectiveId, row.objectiveId);
  assert.equal(task.kind, 'short-answer');
  assert.equal(task.mode, 'independent');
  assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });
  assert.deepEqual(task.acceptedAnswers, [task.answer, ...task.acceptedVariants]);
  assert.ok(task.acceptedAnswers.every(answer => /^[\u3041-\u3096\u30fc]+$/u.test(answer)));
  assert.ok(!/[、,，]/u.test(task.answer), `${task.id}: no respuestas compuestas`);
  assert.ok(row.teaching.steps.some(step => step.examples.some(example => example.answer === task.answer)));
}
assert.equal(taskIds.size, 15);
assert.equal(data.tasks.find(task => task.id === 'task.n5counter.bottles.irregular.3').objectiveId, data.tasks.find(task => task.id === 'task.n5counter.bottles.3').objectiveId);
assert.equal(data.sources.find(source => source.id === 'marugoto-starter-a1-wordbook').pages[0], 81);
assert.equal(data.sources.find(source => source.id === 'irodori-starter-grammar').pages[0], 15);
assert.ok(data.sources.find(source => source.id === 'irodori-starter-grammar').verificationNote?.includes('no se usa'));

function validate(value) {
  const seen = new Set<string>();
  for (const row of value.coverage) for (const id of row.taskIds) {
    assert.ok(!seen.has(id), 'tarea puntuable dos veces'); seen.add(id);
    const task = value.tasks.find(candidate => candidate.id === id);
    assert.ok(task, 'taskId desconocido');
    assert.ok(!/[、,，]/u.test(task.answer), 'respuesta compuesta');
    assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });
    assert.ok(row.teaching.steps.some(step => step.examples.some(example => example.answer === task.answer)), 'enseñanza no modela respuesta');
    assert.equal(task.itemId, row.itemId, 'itemId canónico');
    assert.equal(task.objectiveId, row.objectiveId, 'objectiveId canónico');
  }
}
const duplicate = structuredClone(data); duplicate.coverage[1].taskIds[0] = duplicate.coverage[0].taskIds[0];
assert.throws(() => validate(duplicate), /tarea puntuable dos veces/);
const compound = structuredClone(data); compound.tasks[0].answer = 'ひとり、ふたり';
assert.throws(() => validate(compound), /respuesta compuesta/);
const mismatch = structuredClone(data); mismatch.coverage[0].teaching.steps[0].examples[0].answer = 'ふたり';
assert.throws(() => validate(mismatch), /enseñanza no modela respuesta/);
const noResponseContract = structuredClone(data); delete noResponseContract.tasks[0].responseSpec;
assert.throws(() => validate(noResponseContract), /deeply equal|strictly deep-equal/);
const brokenIdentity = structuredClone(data); brokenIdentity.tasks[0].itemId = 'pattern.unknown';
assert.throws(() => validate(brokenIdentity), /itemId canónico/);

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const result = catalog.validateCatalog();
  assert.equal(result.valid, true, result.checks.filter(check => !check.passed).map(check => `${check.id}: ${check.detail}`).join('; '));
  const projectedLessons = catalog.lessons.filter(lesson => lesson.id.startsWith('lesson.n5counter.'));
  assert.equal(projectedLessons.length, 4);
  assert.deepEqual(projectedLessons.map(lesson => lesson.reference), editorialIds);
  const allCounterObjectives = catalog.objectives.filter(objective => objective.unitId === 'ud.n5.counters');
  assert.equal(allCounterObjectives.length, 14);
  for (const objective of allCounterObjectives) {
    assert.ok(catalog.items.some(item => item.id === objective.itemId), `${objective.id}: itemId resuelto`);
    assert.ok(objective.prerequisites.length, `${objective.id}: requisitos kana canónicos`);
    for (const prerequisite of objective.prerequisites) assert.ok(catalog.objectives.some(value => value.id === prerequisite.objectiveId), `${objective.id}: prerequisite ${prerequisite.objectiveId}`);
  }
  assert.equal(catalog.didacticUnits.find(unit => unit.id === 'ud.n5.counters').objectiveIds.length, 14);
  const payloadIndex = JSON.parse(await readFile(new URL('../src/course/lesson-payloads/index.json', import.meta.url), 'utf8'));
  for (const lesson of projectedLessons) {
    const entry = payloadIndex.payloads[lesson.id];
    assert.ok(entry, `${lesson.id}: índice lazy`);
    const payload = JSON.parse(await readFile(new URL(`../src/course/${entry.path}`, import.meta.url), 'utf8'));
    assert.equal(payload.lessonId, lesson.id, `${lesson.id}: payload de lección`);
    for (const task of data.tasks.filter(task => lesson.tasks.some(candidate => candidate.id === task.id))) {
      const modeled = payload.teachingPlan.steps.some(step => step.examples?.some(example => example.itemId === task.itemId && example.note === `Modelo: ${task.answer}`));
      assert.ok(modeled, `${lesson.id}/${task.id}: respuesta fuente presente en enseñanza proyectada`);
    }
  }
  assert.deepEqual(catalog.lessons.slice(159, 162).map(lesson => lesson.id), ['lesson.n5journey.route','lesson.n5journey.route-actions','review.unit.ud.n5.journeys-action-place'], 'trayectos y su repaso conservan posiciones antes del lote siguiente');
  assert.equal(catalog.lessons[153].id, 'review.unit.ud.n5.time-agenda', 'prefijo previo append-only');
  assert.deepEqual(catalog.lessons.slice(154, 158).map(lesson => lesson.id), projectedLessons.map(lesson => lesson.id));
  assert.equal(catalog.lessons[158].id, 'review.unit.ud.n5.counters');
  assert.deepEqual(catalog.lessons.slice(162, 171).map(lesson => lesson.id), [
    'batch.n5.d01.l01','batch.n5.d01.l02','batch.n5.d01.l03',
    'batch.n5.d01.l04','batch.n5.d01.l05','batch.n5.d01.l06',
    'batch.n5.d01.l07','batch.n5.d01.l08','batch.n5.d01.l09',
  ], 'las nueve lecciones D01 se anexan tras el prefijo integrado');
  assert.equal(catalog.lessons[171].id, 'review.unit.ud.n5.d01.katakana-usos', 'el repaso D01 sigue a sus nueve lecciones');
  assert.deepEqual(catalog.lessons.slice(172, 182).map(lesson => lesson.id), Array.from({length: 10}, (_, index) => `batch.n5.d02.l${String(index + 1).padStart(2, '0')}`), 'D02 se anexa después del repaso D01 en el orden declarado');
  assert.equal(catalog.lessons[182].id, 'review.unit.ud.n5.d02.existence-location', 'el repaso D02 sigue a sus diez lecciones');
} finally { await server.close(); }
console.log('N5 counters integrado: OK (4 IDs; 15 tareas; 14 objetivos únicos; 5 negativos; catálogo, kana canónico, gates y payload lazy).');
