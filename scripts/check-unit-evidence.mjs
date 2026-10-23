import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from './lib/check-server.mjs';

// Fixtures sintéticos en memoria; no se abre ni modifica el guardado del usuario.
const cacheDir = await mkdtemp(join(tmpdir(), 'shirube-check-unit-evidence-'));
const server = await createServer({ configFile: false, cacheDir, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const engine = await server.ssrLoadModule('/src/course/session.ts');
  const { evidenceForUnit: projectUnitEvidence, evidenceForObjectives, evidenceForLesson } = await server.ssrLoadModule('/src/course/evidence.ts');
  const { learningFacts } = await server.ssrLoadModule('/src/course/eligibility.ts');
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const requirements = new Map(await Promise.all(runtime.didacticUnits.map(async unit => [unit.id, await runtime.loadUnitRequirements(unit.id)])));
  const evidenceForUnit = (unitId, session) => projectUnitEvidence(unitId, session, requirements.get(unitId) ?? []);
  const unit = catalog.didacticUnits.find(value => value.id === 'ud.fund.hiragana.vocales');
  const empty = engine.freshSession();
  const noEvidence = evidenceForUnit(unit.id, empty);
  assert.ok(noEvidence.rows.length > 0, 'La forma de filas existe antes del primer intento.');
  assert.ok(noEvidence.rows.every(row => row.percent === null && row.coveredObjectives === 0));
  assert.throws(() => evidenceForUnit('ud.no-existe', empty), RangeError);
  assert.throws(() => evidenceForObjectives(['objective.no-existe'], empty), RangeError);
  assert.deepEqual(evidenceForObjectives([], empty), []);
  assert.deepEqual(evidenceForObjectives([...unit.objectiveIds, ...unit.objectiveIds], empty),
    evidenceForObjectives([...new Set(unit.objectiveIds)], empty), 'La selección deduplica IDs.');

  const taskAt = (lessonId, predicate) => {
    const lesson = catalog.lessons.find(value => value.id === lessonId);
    const task = lesson.tasks.find(predicate);
    assert.ok(task, `fixture task exists: ${lessonId}`);
    return { lesson, task };
  };
  let id = 0;
  const attempt = ({ lesson, task }, { outcome = 'correct', answer = 'respuesta', assisted = false, correction = false, at = '2026-01-01T00:00:00.000Z', round = 1, evidenceRevision = task.evidenceRevision } = {}) => ({
    id: `synthetic-${++id}`, at, lessonId: lesson.id, taskId: task.id, itemId: task.itemId,
    kind: task.kind, mode: task.mode, answer, outcome, assisted, correction, round,
    ...(evidenceRevision !== undefined ? { evidenceRevision } : {}),
  });
  const sessionWith = (...attempts) => ({ ...empty, attempts });
  const readVowelGuided = taskAt('demo.vowels', task => task.itemId === 'kana.a' && task.mode === 'guided');
  const readVowel = taskAt('demo.vowels', task => task.itemId === 'kana.a' && task.mode === 'independent');
  const readReviewVowel = taskAt('demo.review-vowels', task => task.itemId === 'kana.a');
  const legacyAttempt = attempt(readVowel);
  const legacyDecoded = engine.decodeSession(sessionWith(legacyAttempt));
  assert.equal(Object.hasOwn(legacyDecoded.attempts[0], 'objectiveId'), false);
  assert.equal(JSON.stringify(legacyDecoded.attempts[0]), JSON.stringify(legacyAttempt), 'El evento legacy conserva su ausencia de objectiveId.');
  const foreignObjectiveId = 'obj.word.ie.written-form-production';
  const mismatchedAttempt = { ...attempt(readVowel), objectiveId: foreignObjectiveId };
  assert.equal(engine.objectiveIdForAttempt(mismatchedAttempt), undefined);
  assert.throws(() => engine.decodeSession(sessionWith(mismatchedAttempt)), /Invalid demo state/);
  const foreignRows = evidenceForObjectives([foreignObjectiveId], sessionWith(mismatchedAttempt));
  assert.deepEqual([foreignRows.flatMap(row => row.objectives).find(row => row.objectiveId === foreignObjectiveId).correct,
    foreignRows.flatMap(row => row.objectives).find(row => row.objectiveId === foreignObjectiveId).total], [0, 0]);
  assert.deepEqual(learningFacts(sessionWith(mismatchedAttempt)).independentRecall, []);

  const versionedContextTask = catalog.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find(value => value.task.evidenceRevision === 2);
  assert.ok(versionedContextTask, 'hay una tarea con una revisión nueva de evidencia.');
  const versionedRows = evidenceForObjectives([versionedContextTask.task.objectiveId], sessionWith(
    attempt(versionedContextTask, { evidenceRevision: 1 }),
    attempt(versionedContextTask, { evidenceRevision: 2 }),
  ));
  const versionedObjective = versionedRows.flatMap(row => row.objectives).find(row => row.objectiveId === versionedContextTask.task.objectiveId);
  assert.equal(versionedObjective.helped, 1, 'el intento previo se conserva como práctica con apoyo al cambiar la evidencia.');
  assert.equal(versionedObjective.total, 1, 'solo la revisión vigente entra en el denominador independiente.');
  assert.equal(versionedObjective.correct, 1);
  const legacyVersionedAttempt = attempt(versionedContextTask);
  delete legacyVersionedAttempt.evidenceRevision;
  const legacyVersionedRows = evidenceForObjectives([versionedContextTask.task.objectiveId], sessionWith(legacyVersionedAttempt));
  const legacyVersionedObjective = legacyVersionedRows.flatMap(row => row.objectives).find(row => row.objectiveId === versionedContextTask.task.objectiveId);
  assert.deepEqual([legacyVersionedObjective.correct, legacyVersionedObjective.total, legacyVersionedObjective.helped], [0, 0, 1],
    'un intento histórico sin revisión se conserva como apoyado, nunca como recuperación independiente vigente.');
  const currentVersionedRows = evidenceForObjectives([versionedContextTask.task.objectiveId], sessionWith(
    attempt(versionedContextTask, { evidenceRevision: 2 }),
  ));
  const currentVersionedObjective = currentVersionedRows.flatMap(row => row.objectives).find(row => row.objectiveId === versionedContextTask.task.objectiveId);
  assert.deepEqual([currentVersionedObjective.correct, currentVersionedObjective.total, currentVersionedObjective.helped], [1, 1, 0],
    'un intento de la revisión actual sí acredita recuperación independiente.');
  const writableRevisionTask = runtime.lessons.flatMap(lesson => lesson.tasks.map((task, taskIndex) => ({ lesson, task, taskIndex })))
    .find(value => value.task.evidenceRevision === 2 && value.task.kind === 'writing');
  assert.ok(writableRevisionTask, 'la tarea revisada de producción escrita existe en el runtime.');
  const recordedRevision = engine.recordAnswer({ ...engine.freshSession(), phase: 'practice',
    lessonIndex: runtime.lessonIndexById.get(writableRevisionTask.lesson.id), taskIndex: writableRevisionTask.taskIndex,
    answer: runtime.itemFor(writableRevisionTask.task.itemId).form });
  assert.equal(recordedRevision.attempts.at(-1)?.evidenceRevision, 2,
    'recordAnswer persiste en el intento la revisión conservada por runtime.');

  const helped = evidenceForUnit(unit.id, sessionWith(attempt(readVowelGuided)));
  const helpedRow = helped.rows.find(row => row.dimension === 'kana-decoding');
  assert.equal(helpedRow.helped, 1);
  assert.equal(helpedRow.total, 0);
  assert.equal(helpedRow.percent, null);
  for (const support of [{ assisted: true }, { correction: true }]) {
    const supportRow = evidenceForUnit(unit.id, sessionWith(attempt(readVowel, support))).rows.find(row => row.dimension === 'kana-decoding');
    assert.equal(supportRow.helped, 1);
    assert.equal(supportRow.total, 0);
  }

  const retried = evidenceForUnit(unit.id, sessionWith(
    attempt(readVowel, { outcome: 'wrong', at: '2026-01-01T00:00:00.000Z' }),
    attempt(readVowel, { outcome: 'correct', at: '2025-12-31T23:59:59.000Z' }),
  ));
  const retryRow = retried.rows.find(row => row.dimension === 'kana-decoding');
  assert.equal(retryRow.total, 1, 'Duplicados del mismo lesson/task/round cuentan una vez.');
  assert.equal(retryRow.wrong, 1, 'Se conserva el primer registro aunque un duplicado posterior tenga una fecha local anterior.');

  const redirectedTask = taskAt('demo.review-mixed', task => task.itemId === 'word.ai' && task.kind === 'reading');
  const redirected = evidenceForUnit('ud.fund.mora-y-vocales-seguidas', sessionWith(attempt(redirectedTask, { outcome: 'wrong', answer: 'amor' })));
  const redirectedRow = redirected.rows.find(row => row.dimension === 'kana-decoding');
  assert.equal(redirectedRow.redirected, 1);
  assert.equal(redirectedRow.total, 0);

  const crossUnitReview = evidenceForUnit(unit.id, sessionWith(attempt(readReviewVowel)));
  assert.equal(crossUnitReview.rows.find(row => row.dimension === 'kana-decoding').correct, 1,
    'Repaso de otra actividad cuenta si su tarea conserva el objectiveId de esta unidad.');

  const omitted = evidenceForUnit(unit.id, sessionWith(attempt(readVowel, { outcome: 'omitted' })));
  const omittedRow = omitted.rows.find(row => row.dimension === 'kana-decoding');
  assert.equal(omittedRow.total, 1);
  assert.equal(omittedRow.omitted, 1);
  assert.equal(omittedRow.correct, 0);

  const selectedUnitObjectives = evidenceForObjectives(unit.objectiveIds, sessionWith(attempt(readVowel)));
  assert.deepEqual(selectedUnitObjectives, evidenceForUnit(unit.id, sessionWith(attempt(readVowel))).rows,
    'La unidad reutiliza exactamente la proyección por objetivos.');
  const lessonIds = [...new Set([...readVowel.lesson.introducedObjectiveIds, ...readVowel.lesson.tasks.map(task => task.objectiveId)])];
  const lessonRows = evidenceForLesson(readVowel.lesson, sessionWith(attempt(readVowel)));
  assert.deepEqual(lessonRows.flatMap(row => row.objectives.map(objective => objective.objectiveId)), lessonIds,
    'La lección proyecta su unión declarada y los objectiveId de sus tareas.');
  assert.equal(lessonRows.flatMap(row => row.objectives).find(row => row.objectiveId === readVowel.task.objectiveId).total, 1);
  assert.equal(evidenceForLesson(readVowel.lesson, sessionWith(attempt(readReviewVowel)))
    .flatMap(row => row.objectives).find(row => row.objectiveId === readVowel.task.objectiveId).correct, 1,
    'La evidencia de un repaso transversal contribuye a la lección que introdujo el objetivo.');

  const bank = catalog.lessons.find(value => value.reviewBank && value.tasks.length > 1);
  assert.ok(bank, 'fixture partial review bank exists');
  const partialBank = { ...bank, tasks: bank.tasks.slice(0, 1) };
  const bankObjectiveId = partialBank.tasks[0].objectiveId;
  const bankObjectiveAttempt = catalog.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find(value => value.lesson.id !== partialBank.id && value.task.objectiveId === bankObjectiveId);
  assert.ok(bankObjectiveAttempt, 'fixture has an activity for a partial-bank objective');
  const partialRows = evidenceForLesson(partialBank, sessionWith(attempt(bankObjectiveAttempt)));
  assert.deepEqual(partialRows.flatMap(row => row.objectives.map(objective => objective.objectiveId)),
    [...new Set(partialBank.tasks.map(task => task.objectiveId))], 'Un banco parcial usa solo objetivos de sus tareas.');
  assert.equal(partialRows.flatMap(row => row.objectives).reduce((sum, row) => sum + row.total + row.helped + row.redirected, 0), 1,
    'Un banco parcial agrega evidencia de otra actividad para el objetivo seleccionado.');

  const sameItemTasks = catalog.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find((left, _, all) => all.some(right => right.task.itemId === left.task.itemId && right.task.objectiveId !== left.task.objectiveId));
  assert.ok(sameItemTasks, 'fixture has same item with distinct objectives');
  const pairedTask = catalog.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find(value => value.task.itemId === sameItemTasks.task.itemId && value.task.objectiveId !== sameItemTasks.task.objectiveId);
  const separateObjectives = evidenceForObjectives([sameItemTasks.task.objectiveId, pairedTask.task.objectiveId],
    sessionWith(attempt(sameItemTasks), attempt(pairedTask)));
  const pairedRows = separateObjectives.flatMap(row => row.objectives);
  assert.equal(pairedRows.length, 2);
  assert.ok(pairedRows.every(row => row.total + row.helped + row.redirected === 1),
    'El mismo ítem conserva cada intento bajo su objectiveId explícito, incluso si una tarea es guiada.');

  const frozenSession = Object.freeze({ attempts: Object.freeze([Object.freeze(attempt(readVowel))]) });
  const before = JSON.stringify(frozenSession);
  evidenceForObjectives([readVowel.task.objectiveId], frozenSession);
  evidenceForLesson(readVowel.lesson, frozenSession);
  assert.equal(JSON.stringify(frozenSession), before, 'Las proyecciones no mutan la sesión.');

  console.log('OK: evidencia vigente/histórica, intento versionado, unidad/objetivos/lección, banco parcial, deduplicación, orden append-only, filtros y no mutación.');
} finally {
  await server.close();
  await rm(cacheDir, { recursive: true, force: true });
}
