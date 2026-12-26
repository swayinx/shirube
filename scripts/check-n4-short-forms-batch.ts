import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const batch = JSON.parse(await readFile(new URL('../src/course/n4-short-forms-batch.json', import.meta.url), 'utf8'));
const coverPlan = JSON.parse(await readFile(new URL('../src/course/cover-plan.json', import.meta.url), 'utf8'));
const payloadIndex = JSON.parse(await readFile(new URL('../src/course/lesson-payloads/index.json', import.meta.url), 'utf8'));
const n4Metadata = JSON.parse(await readFile(new URL('../src/course/n4-catalog-metadata.json', import.meta.url), 'utf8'));

const kana = value => [...new Set((value.match(/[\u3041-\u3096\u30fc]/gu) ?? []))].sort().join('');

// 1. Integridad general del lote fuente
assert.equal(batch.schema, 1);
assert.equal(batch.status, 'draft');
assert.equal(batch.integrationStatus, 'integrated');
assert.equal(batch.compatibility.catalogIntegrated, true);
assert.equal(batch.compatibility.sessionVersion, 1);
assert.equal(batch.compatibility.existingLessonIdsPreserved, true);
assert.equal(batch.compatibility.appendOnlyWhenIntegrated, true);
assert.equal(batch.compatibility.fillersUsed, false);
assert.equal(batch.compatibility.mediaCreated, false);
assert.equal(batch.review.japaneseReview, 'pending');
assert.equal(batch.review.sourceLicenseReview, 'pending');
assert.deepEqual(batch.editorialIds, ['N4.01.1', 'N4.01.2']);

// 2. Comprobación de exclusión estricta de N4.01.3–.6
for (const excluded of ['N4.01.3', 'N4.01.4', 'N4.01.5', 'N4.01.6', 'escritura manual', 'escucha', 'habla']) {
  assert(batch.scope.excluded.some(value => value.includes(excluded)), `Alcance excluido ausente: ${excluded}`);
}

// 3. Fuentes y licencias
for (const source of batch.sourceRefs) {
  assert.ok(source.title && source.url && source.license, `${source.id}: fuente/licencia incompleta`);
  assert.ok(source.accessedAt && source.claims.length, `${source.id}: claims o acceso incompleto`);
  assert.equal(source.review.status, 'pending', `${source.id}: revisión debe ser pending`);
}

// 4. Ítems y lexemas
assert.equal(batch.items.length, 4);
assert.equal(batch.lexemes.length, 4);
const expectedForms = {
  'pattern.n4sf.nomu': 'のむ',
  'pattern.n4sf.taberu': 'たべる',
  'pattern.n4sf.iku': 'いく',
  'pattern.n4sf.suru': 'する',
};
for (const item of batch.items) {
  assert.equal(item.form, expectedForms[item.id], `${item.id}: forma no coincide`);
  assert.equal(item.review.status, 'draft');
}

// 5. Lecciones y Tareas
assert.equal(batch.lessons.length, 2);
const expectedAnswers = {
  'task.n4sf.nomu.nonpast-positive': 'のむ',
  'task.n4sf.taberu.nonpast-negative': 'たべない',
  'task.n4sf.iku.past-positive': 'いった',
  'task.n4sf.suru.past-negative': 'しなかった',
};
for (const lesson of batch.lessons) {
  assert.equal(lesson.payloadLoading, 'deferred');
  assert.equal(lesson.coverStatus, 'pending-selection');
  for (const task of lesson.tasks) {
    assert.equal(task.kind, 'short-answer');
    assert.equal(task.mode, 'independent');
    assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });
    assert.equal(task.answer, expectedAnswers[task.id]);
    assert.deepEqual(task.acceptedAnswers, [expectedAnswers[task.id]]);
    const expectedKana = [...new Set([...kana(task.stimulus), ...kana(task.answer)])].sort().join('');
    assert.equal([...new Set(task.kanaRequirement)].sort().join(''), expectedKana, `${task.id}: kanaRequirement exacto`);
  }
}

// 6. Dependencias de integración N5 resueltas
for (const dep of batch.integrationDependencies) {
  assert.equal(dep.status, 'resolved');
  assert.ok(dep.objectiveIds.length > 0);
}

// 7. Paridad de metadatos de catálogo (proyección)
assert.equal(n4Metadata.items.length, batch.items.length);
assert.equal(n4Metadata.objectives.length, batch.objectives.length);
assert.equal(n4Metadata.lessons.length, batch.lessons.length);
assert.equal(n4Metadata.units.length, batch.units.length);
assert.ok(n4Metadata.lessons.every(l => l.payloadLoading === 'deferred'));

// 8. Registro de portadas pendientes en cover-plan.json
const n4Targets = ['pending.unit.ud-n4-short-forms-verbs', 'pending.lesson.lesson-n4sf-nonpast', 'pending.lesson.lesson-n4sf-past'];
for (const targetId of n4Targets) {
  const entry = coverPlan.covers.find(c => c.id === targetId);
  assert.ok(entry, `Falta portada en cover-plan.json: ${targetId}`);
  assert.equal(entry.status, 'pending');
}

// 9. Verificación de payloads generados
for (const lessonId of ['lesson.n4sf.nonpast', 'lesson.n4sf.past', 'review.unit.ud.n4.short-forms.verbs']) {
  assert.ok(payloadIndex.payloads[lessonId], `Falta entrada en index.json para ${lessonId}`);
  const payloadRaw = await readFile(new URL(`../src/course/lesson-payloads/${lessonId}.json`, import.meta.url), 'utf8');
  const payloadHash = createHash('sha256').update(payloadRaw).digest('hex');
  assert.equal(payloadIndex.payloads[lessonId].sha256, payloadHash, `Hash mismatch para ${lessonId}`);
  const payload = JSON.parse(payloadRaw);
  assert.equal(payload.schema, 1);
  assert.equal(payload.lessonId, lessonId);
  assert.ok(payload.items.length > 0);
  assert.ok(payload.tasks.length > 0);
  assert.ok(payload.tasks.every(t => t.prompt && t.acceptedAnswers?.length));
}

// 10. Verificación en runtime SSR: catálogo, integridad y guardia de elegibilidad determinista
const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');

  // Prefijo legacy e índices append-only
  assert.equal(catalog.lessons[110].id, 'batch.n5.communication.identity', 'Prefijo histórico 110 intacto');
  assert.equal(catalog.lessons[138].id, 'review.unit.ud.fund.hiragana.k-ko-recovery');
  assert.equal(catalog.lessons[139].id, 'curriculum.hiragana.ko-recovery');
  assert.equal(catalog.lessons[140].id, 'curriculum.hiragana.k-recovery');
  assert.equal(catalog.lessons[141].id, 'lesson.n4sf.nonpast');
  assert.equal(catalog.lessons[142].id, 'lesson.n4sf.past');
  assert.equal(catalog.lessons[143].id, 'review.unit.ud.n4.short-forms.verbs');
  assert.ok(catalog.lessons.length >= 144, 'El prefijo histórico completo de 144 lecciones permanece disponible');

  // Prerrequisitos de objetivos resueltos en el catálogo
  for (const objective of batch.objectives) {
    const catalogObj = catalog.objectives.find(o => o.id === objective.id);
    assert.ok(catalogObj, `Objetivo ${objective.id} ausente en catalog`);
    assert.equal(catalogObj.modality, 'written-production');
    assert.equal(catalogObj.dimension, 'written-structure-retrieval');
    for (const prereq of catalogObj.prerequisites) {
      const referenced = catalog.objectives.find(o => o.id === prereq.objectiveId);
      assert.ok(referenced, `Prerrequisito ${prereq.objectiveId} de ${objective.id} no existe en catálogo`);
      assert.equal(referenced.modality, prereq.modality, `Modalidad de prerrequisito ${prereq.objectiveId} mismatch`);
    }
  }

  // Guardia de elegibilidad determinista
  const empty = sessionApi.freshSession();
  const nonpastEmpty = eligibility.eligibilityForLesson('lesson.n4sf.nonpast', empty, { access: 'preview' });
  assert.equal(nonpastEmpty.eligible, false, 'lesson.n4sf.nonpast debe estar bloqueada con sesión vacía');
  assert.ok(nonpastEmpty.missingPrerequisites.length > 0);

  const pastEmpty = eligibility.eligibilityForLesson('lesson.n4sf.past', empty, { access: 'preview' });
  assert.equal(pastEmpty.eligible, false, 'lesson.n4sf.past debe estar bloqueada con sesión vacía');
  assert.ok(pastEmpty.missingPrerequisites.length > 0);

  // Fixture sintético para satisfacer prerrequisitos de nonpast
  const nonpastLesson = catalog.lessons.find(l => l.id === 'lesson.n4sf.nonpast');
  const nonpastPrereqs = new Set(nonpastLesson.introducedObjectiveIds.flatMap(id => {
    const obj = catalog.objectives.find(o => o.id === id);
    return obj.prerequisites.map(p => p.objectiveId);
  }));

  const syntheticAttempts: Array<Record<string, any>> = [];
  let atId = 1;
  for (const prereqId of nonpastPrereqs) {
    const taskEntry = catalog.lessons.flatMap(l => l.tasks.map(t => ({ lessonId: l.id, task: t })))
      .find(entry => entry.task.objectiveId === prereqId && entry.task.mode === 'independent');
    assert.ok(taskEntry, `No existe tarea independiente en el catálogo para el prerrequisito ${prereqId}`);
    syntheticAttempts.push({
      id: `synthetic-attempt-${atId++}`,
      lessonId: taskEntry.lessonId,
      taskId: taskEntry.task.id,
      itemId: taskEntry.task.itemId,
      kind: taskEntry.task.kind,
      mode: 'independent',
      response: 'test-fixture',
      outcome: 'correct',
      at: '2026-10-18T12:00:00.000Z',
      assisted: false,
      round: 1,
    });
  }

  const syntheticSession = { ...empty, attempts: syntheticAttempts };
  const nonpastSynthetic = eligibility.eligibilityForLesson('lesson.n4sf.nonpast', syntheticSession, { access: 'preview' });
  assert.equal(nonpastSynthetic.eligible, true, 'lesson.n4sf.nonpast debe ser elegible cuando se satisfacen sus prerrequisitos sintéticos');
  assert.equal(nonpastSynthetic.missingPrerequisites.length, 0);

  // Omitiendo un prerrequisito vuelve a bloquearse
  const partialSession = { ...empty, attempts: syntheticAttempts.slice(1) };
  assert.equal(eligibility.eligibilityForLesson('lesson.n4sf.nonpast', partialSession, { access: 'preview' }).eligible, false);

  console.log('N4 short forms batch guard: OK (integración, contratos, prerrequisitos y elegibilidad comprobados)');
} finally {
  await server.close();
}
