import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const batchUrl = new URL('../src/course/n5-time-agenda-batch.json', import.meta.url);
const batch = JSON.parse(await readFile(batchUrl, 'utf8'));

const fundUrl = new URL('../src/course/fundamentals-batch.json', import.meta.url);
const kanaExtUrl = new URL('../src/course/kana-extension.json', import.meta.url);
const yoonUrl = new URL('../src/course/yoon-batch.json', import.meta.url);
const f07Url = new URL('../src/course/f07-batch.json', import.meta.url);
const catalogUrl = new URL('../src/course/catalog.ts', import.meta.url);

const fund = JSON.parse(await readFile(fundUrl, 'utf8'));
const kanaExt = JSON.parse(await readFile(kanaExtUrl, 'utf8'));
const yoon = JSON.parse(await readFile(yoonUrl, 'utf8'));
const f07 = JSON.parse(await readFile(f07Url, 'utf8'));
const catalogText = await readFile(catalogUrl, 'utf8');

const canonicalKanaObjectiveIds = new Set([
  ...fund.objectives.map(o => o.id),
  ...kanaExt.objectives.map(o => o.id),
  ...yoon.objectives.map(o => o.id),
  ...f07.objectives.map(o => o.id),
  ...(catalogText.match(/obj\.[a-z0-9.-]+/g) ?? [])
]);

const ids = (rows, label) => {
  const values = rows.map(({ id }) => id);
  assert.equal(new Set(values).size, values.length, `${label}: IDs duplicados`);
  return new Set(values);
};

const kana = value => [...new Set((value.match(/[\u3041-\u3096\u30fc]/gu) ?? []))].sort().join('');

export function validateN5TimeAgendaBatch(targetBatch, validCanonicalIds = canonicalKanaObjectiveIds) {
  // 1. Estado y metadatos de lote
  assert.equal(targetBatch.schema, 1, 'schema debe ser 1');
  assert.equal(targetBatch.status, 'draft', 'status debe ser draft');
  assert.equal(targetBatch.integrationStatus, 'integrated', 'debe declarar integración runtime');

  // 2. Compatibilidad y aislamiento
  assert.equal(targetBatch.compatibility.catalogIntegrated, true, 'debe coincidir con catálogo runtime');
  assert.equal(targetBatch.compatibility.sessionVersion, 1, 'sessionVersion debe ser 1');
  assert.equal(targetBatch.compatibility.existingLessonIdsPreserved, true, 'preserva IDs de lección');
  assert.equal(targetBatch.compatibility.appendOnlyWhenIntegrated, true, 'append-only al integrar');
  assert.equal(targetBatch.compatibility.mediaCreated, false, 'sin medios prematuros');
  assert.equal(targetBatch.compatibility.fillersUsed, false, 'sin imágenes ni contenido de relleno');

  // 3. Alcance editorial canónico N5.06.1–.6
  assert.deepEqual(
    targetBatch.editorialIds,
    ['N5.06.1', 'N5.06.2', 'N5.06.3', 'N5.06.4', 'N5.06.5', 'N5.06.6'],
    'debe cubrir exactamente N5.06.1 a N5.06.6'
  );

  // 4. Colecciones de entidades e IDs únicos
  const sourceIds = ids(targetBatch.sourceRefs, 'fuentes');
  const lexemeIds = ids(targetBatch.lexemes, 'lexemas');
  const itemIds = ids(targetBatch.items, 'ítems');
  const unitIds = ids(targetBatch.units, 'unidades');
  const objectiveIds = ids(targetBatch.objectives, 'objetivos');
  const lessonIds = ids(targetBatch.lessons, 'lecciones');
  const planLessonIds = ids(targetBatch.teachingPlans.map(p => ({ id: p.lessonId })), 'planes de enseñanza');

  ids(targetBatch.teachingPlans.flatMap(p => p.steps), 'pasos de enseñanza');
  ids(targetBatch.teachingPlans.flatMap(p => p.steps.flatMap(s => s.examples)), 'ejemplos de enseñanza');

  assert.equal(new Set(targetBatch.lexemes.map(({ form }) => form)).size, targetBatch.lexemes.length, 'lexemas: formas duplicadas');

  // 5. Verificación de fuentes primarias
  for (const source of targetBatch.sourceRefs) {
    assert.ok(source.title && source.url && source.license, `${source.id}: fuente/licencia incompleta`);
    assert.ok(source.accessedAt && Array.isArray(source.claims) && source.claims.length > 0, `${source.id}: claims vacíos`);
    assert.equal(source.review?.status, 'pending', `${source.id}: estado de revisión debe ser pending`);
  }
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('temario-02-n5-n4.md#N5-06')), 'falta referencia editorial canónica N5.06');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('Grammar_all.pdf')), 'falta referencia Irodori Starter Grammar');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('MarugotoStarterWordbook_EN.pdf')), 'falta referencia Marugoto Wordbook');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('Y_all.pdf')), 'falta referencia Irodori Elementary 1');

  // 6. Verificación de lexemas
  for (const lexeme of targetBatch.lexemes) {
    assert.ok(sourceIds.has(lexeme.sourceRef), `${lexeme.id}: sourceRef inexistente`);
    assert.match(lexeme.form, /^[\u3041-\u3096\u30fc]+$/u, `${lexeme.id}: forma fuera del conjunto kana`);
    assert.equal(lexeme.review?.status, 'pending');
  }

  // 7. Verificación de ítems
  for (const item of targetBatch.items) {
    assert.ok(item.id.startsWith('pattern.n5time.'), `${item.id}: prefijo de ítem incorrecto`);
    assert.match(item.form, /^[\u3041-\u3096\u30fc]+$/u, `${item.id}: forma no kana`);
    assert.ok(item.reading && item.meaning && item.context && item.source, `${item.id}: campos requeridos incompletos`);
    assert.equal(item.review?.status, 'draft');
  }

  // 8. Verificación de unidades didácticas
  assert.equal(targetBatch.units.length, 1, 'debe declarar exactamente una unidad didáctica integradora');
  for (const unit of targetBatch.units) {
    assert.equal(unit.status, 'draft');
    assert.deepEqual(unit.editorialIds, targetBatch.editorialIds);
    assert.ok(unit.lessons.every(id => lessonIds.has(id)), `${unit.id}: lecciones desconocidas`);
    assert.equal(unit.cover.status, 'pending-selection');
    assert.equal(unit.cover.mediaId, null);
    assert.ok(unit.scope && unit.scope.includes('Parcial'), `${unit.id}: alcance debe delimitar cobertura parcial honesta`);
  }

  // 9. Verificación de objetivos y prerrequisitos
  assert.equal(targetBatch.objectives.length, 8, 'debe contener exactamente 8 objetivos observables');
  for (const objective of targetBatch.objectives) {
    assert.ok(itemIds.has(objective.itemId), `${objective.id}: itemId inexistente`);
    assert.ok(unitIds.has(objective.unitId), `${objective.id}: unitId inexistente`);
    assert.ok(targetBatch.editorialIds.includes(objective.editorialId), `${objective.id}: editorialId fuera de alcance`);
    assert.equal(objective.modality, 'written-production');
    assert.equal(objective.dimension, 'written-structure-retrieval');
    assert.equal(objective.status, 'draft');
    assert.equal(objective.review?.status, 'draft');

    // Prerrequisitos no vacíos: vinculación canónica ejecutable
    assert.ok(
      Array.isArray(objective.prerequisites) && objective.prerequisites.length > 0,
      `${objective.id}: prerrequisitos no pueden ser un placeholder vacío para runtime`
    );
    for (const prereq of objective.prerequisites) {
      assert.ok(prereq.objectiveId, `${objective.id}: prerrequisito sin objectiveId`);
      assert.ok(
        validCanonicalIds.has(prereq.objectiveId),
        `${objective.id}: prerrequisito ${prereq.objectiveId} no existe en catálogo canónico de fundamentos/kana`
      );
      assert.equal(prereq.modality, 'reading', `${objective.id}: modalidad de prerrequisito kana debe ser reading`);
      assert.equal(prereq.relation, 'independent-recall', `${objective.id}: relación de prerrequisito debe ser independent-recall`);
      assert.ok(prereq.reason && prereq.reason.length > 10, `${objective.id}: razón de prerrequisito insuficiente`);
    }
  }

  // 10. Verificación de lecciones
  assert.equal(targetBatch.lessons.length, 4, 'debe estructurarse en 4 lecciones de uso cohesivas');
  for (const lesson of targetBatch.lessons) {
    assert.ok(targetBatch.editorialIds.includes(lesson.editorialId));
    assert.equal(lesson.coverStatus, 'pending-selection');
    assert.ok(planLessonIds.has(lesson.id), `${lesson.id}: falta plan de enseñanza previo`);
    assert.equal(lesson.tasks.length, 2, `${lesson.id}: cada lección debe contener exactamente dos tareas`);
  }

  // 11. Verificación de planes de enseñanza previa y cobertura de tareas
  assert.equal(targetBatch.teachingPlans.length, 4, 'debe existir un plan de enseñanza por lección');
  for (const plan of targetBatch.teachingPlans) {
    assert.ok(lessonIds.has(plan.lessonId));
    assert.ok(plan.steps.length > 0, `${plan.lessonId}: pasos de enseñanza vacíos`);

    const lesson = targetBatch.lessons.find(l => l.id === plan.lessonId);
    const lessonTaskObjectiveIds = new Set(lesson.tasks.map(t => t.objectiveId));
    const planIntroducedObjectiveIds = new Set(plan.steps.flatMap(s => s.introducedObjectiveIds));

    // GUARDIA COBERTURA PLANES-TAREAS (Importante 4)
    assert.deepEqual(
      planIntroducedObjectiveIds,
      lessonTaskObjectiveIds,
      `${plan.lessonId}: los objetivos introducidos en los pasos del plan deben cubrir exactamente los objetivos de las tareas de la lección`
    );

    for (const step of plan.steps) {
      assert.equal(step.kind, 'explanation');
      assert.ok(step.title && step.paragraphs.length > 0);
      assert.ok(step.itemIds.every(id => itemIds.has(id)));
      assert.ok(step.introducedObjectiveIds.every(id => objectiveIds.has(id)));
      assert.ok(step.examples.length > 0);
      for (const ex of step.examples) {
        assert.ok(itemIds.has(ex.itemId));
        assert.ok(ex.context);
      }
    }
  }

  // 12. Verificación de tareas y contratos
  const taskIds = new Set();
  const allAcceptedAnswersKana: string[] = [];
  for (const lesson of targetBatch.lessons) {
    for (const task of lesson.tasks) {
      assert.ok(!taskIds.has(task.id), `${task.id}: ID de tarea repetido`);
      taskIds.add(task.id);
      assert.ok(itemIds.has(task.itemId), `${task.id}: itemId inexistente`);
      assert.ok(objectiveIds.has(task.objectiveId), `${task.id}: objectiveId inexistente`);

      const linkedObj = targetBatch.objectives.find(row => row.id === task.objectiveId);
      assert.equal(linkedObj.itemId, task.itemId, `${task.id}: desajuste objetivo/ítem`);

      assert.equal(task.kind, 'short-answer');
      assert.equal(task.mode, 'independent');
      assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });

      assert.deepEqual(task.acceptedAnswers, [task.answer, ...task.acceptedVariants], `${task.id}: acceptedAnswers inconsistente`);
      assert.ok(task.acceptedAnswers.every(ans => /^[\u3041-\u3096\u30fc]+$/u.test(ans)), `${task.id}: respuesta no kana`);
      assert.ok(sourceIds.has(task.sourceRef), `${task.id}: sourceRef inexistente`);
      assert.ok(lexemeIds.has(task.lexemeId), `${task.id}: lexemeId inexistente`);

      // Verificación inequívoca de estímulo horario en N5.06.5
      if (task.id === 'task.n5time.span-kara-made') {
        assert.equal(task.stimulus, '9:00 - 5:00', 'estímulo horario debe ser inequívoco 9:00 - 5:00 para corresponder a くじ y ごじ');
      }

      const expectedKana = kana([task.stimulus, ...task.acceptedAnswers].join(''));
      assert.equal(
        [...new Set(task.kanaRequirement)].sort().join(''),
        expectedKana,
        `${task.id}: kanaRequirement no coincide exactamente con estímulo + respuestas aceptadas`
      );

      for (const ans of task.acceptedAnswers) {
        allAcceptedAnswersKana.push(ans);
      }
    }
  }
  assert.equal(taskIds.size, 8, 'debe haber exactamente 8 tareas');
  assert.equal(objectiveIds.size, taskIds.size, 'debe haber un objetivo exclusivo por cada tarea');

  // 13. Verificación de dependencias de integración y bloqueo de integración vacía
  const allDeclaredPrereqIds = new Set(targetBatch.objectives.flatMap(o => o.prerequisites.map(p => p.objectiveId)));
  const integrationDependencyKanaIds = new Set(
    targetBatch.integrationDependencies.filter(d => ['F.03', 'F.05', 'F.07/F.09'].includes(d.editorialId)).flatMap(d => d.objectiveIds)
  );

  for (const dep of targetBatch.integrationDependencies) {
    assert.equal(dep.status, 'blocked-unintegrated');
    assert.ok(dep.reason && dep.reason.length > 10, `${dep.editorialId}: motivo de bloqueo insuficiente`);
  }
  // Guardia: no puede haber prerrequisitos canónicos sin mapeo en dependencias de integración
  for (const prereqId of allDeclaredPrereqIds) {
    assert.ok(
      integrationDependencyKanaIds.has(prereqId),
      `Prerrequisito ${prereqId} no está registrado en las dependencias de integración canónicas`
    );
  }

  // 14. Requisitos por modalidad y unión real de caracteres
  const expectedProductionKana = kana(allAcceptedAnswersKana.join(''));
  for (const req of targetBatch.modalityRequirements) {
    assert.ok(
      ['reading', 'listening', 'keyboard', 'handwriting', 'written-production', 'speaking'].includes(req.modality),
      `${req.modality}: modalidad inválida`
    );
    assert.ok(['proposed', 'not-applicable'].includes(req.status), `${req.modality}: status fuera del enum`);
    assert.ok(typeof req.kana === 'string');
    assert.ok(req.note && req.note.length > 10);

    // GUARDIA UNIÓN REAL DE MODALIDAD ESCRITA (Importante 5)
    if (req.modality === 'written-production') {
      assert.equal(
        kana(req.kana),
        expectedProductionKana,
        'modalityRequirements[written-production].kana debe coincidir exactamente con la unión real de caracteres kana de las tareas'
      );
    }
  }

  // 15. Alcance y exclusiones documentadas
  for (const excluded of ['kanji', 'escucha', 'habla', 'escritura manual', 'N5.05', 'N5.07', 'N5.08', 'minutos', 'fechas completas', 'ごろ']) {
    assert.ok(
      targetBatch.scope.excluded.some(val => val.includes(excluded)),
      `alcance excluido no documenta: ${excluded}`
    );
  }

  // 16. Estado de revisión del lote
  assert.equal(targetBatch.review.status, 'draft');
  assert.equal(targetBatch.review.reviewedAt, null);
  assert.equal(targetBatch.review.sourceLicenseReview, 'pending');
  assert.equal(targetBatch.review.japaneseReview, 'pending');
  assert.equal(targetBatch.review.pedagogicalReview, 'pending');

  return {
    units: targetBatch.units.length,
    lessons: targetBatch.lessons.length,
    tasks: taskIds.size,
    objectives: objectiveIds.size,
    sources: targetBatch.sourceRefs.length,
    prerequisitesTotal: allDeclaredPrereqIds.size,
    writtenKanaCount: expectedProductionKana.length
  };
}

// Ejecución sobre el lote real
const summary = validateN5TimeAgendaBatch(batch);

// 17. COMPROBACIONES NEGATIVAS FOCALES
// Prueba negativa 1: omisión de objetivo de tarea en introducedObjectiveIds del plan de enseñanza
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.teachingPlans[0].steps[0].introducedObjectiveIds = [
    defectiveBatch.teachingPlans[0].steps[0].introducedObjectiveIds[0]
  ]; // Se omite el segundo objetivo de la lección
  assert.throws(
    () => validateN5TimeAgendaBatch(defectiveBatch),
    /los objetivos introducidos en los pasos del plan deben cubrir exactamente los objetivos de las tareas de la lección/,
    'Comprobación negativa 1 falló: la guardia debió rechazar un plan que no cubra los objetivos de sus tareas'
  );
}

// Prueba negativa 2: omisión de caracteres kana en modalityRequirements.written-production
{
  const defectiveBatch = structuredClone(batch);
  const writtenReq = defectiveBatch.modalityRequirements.find(r => r.modality === 'written-production');
  writtenReq.kana = writtenReq.kana.replace('く', ''); // Omisión intencional de un kana real
  assert.throws(
    () => validateN5TimeAgendaBatch(defectiveBatch),
    /modalityRequirements\[written-production\]\.kana debe coincidir exactamente con la unión real de caracteres kana de las tareas/,
    'Comprobación negativa 2 falló: la guardia debió rechazar una lista de kana incompleta en written-production'
  );
}

// Prueba negativa 3: prerrequisitos vacíos (placeholder que no puede ir a runtime)
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.objectives[0].prerequisites = [];
  assert.throws(
    () => validateN5TimeAgendaBatch(defectiveBatch),
    /prerrequisitos no pueden ser un placeholder vacío para runtime/,
    'Comprobación negativa 3 falló: la guardia debió rechazar un objetivo con prerrequisitos vacíos'
  );
}

// Prueba negativa 4: estímulo 24h ambiguo frente a respuesta ごじ
{
  const defectiveBatch = structuredClone(batch);
  const spanTask = defectiveBatch.lessons[2].tasks.find(t => t.id === 'task.n5time.span-kara-made');
  spanTask.stimulus = '9:00 - 17:00';
  assert.throws(
    () => validateN5TimeAgendaBatch(defectiveBatch),
    /estímulo horario debe ser inequívoco 9:00 - 5:00/,
    'Comprobación negativa 4 falló: la guardia debió rechazar un estímulo 9:00 - 17:00 frente a ごじ'
  );
}

console.log(
  `N5 tiempo y agenda guardia focal: OK (${summary.units} unidad, ${summary.lessons} lecciones, ${summary.tasks} tareas, ${summary.objectives} objetivos, ${summary.sources} fuentes, ${summary.prerequisitesTotal} prerrequisitos canónicos kana verificados, ${summary.writtenKanaCount} caracteres kana en unión escrita; 4 comprobaciones negativas superadas).`
);
