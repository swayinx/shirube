import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const batchUrl = new URL('../src/course/n5-numbers-prices-batch.json', import.meta.url);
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

export function validateN5NumbersPricesBatch(targetBatch, validCanonicalIds = canonicalKanaObjectiveIds) {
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

  // 3. Alcance editorial canónico N5.05.1 y N5.05.6 exclusivamente
  assert.deepEqual(
    targetBatch.editorialIds,
    ['N5.05.1', 'N5.05.6'],
    'debe cubrir exclusivamente los IDs editoriales N5.05.1 y N5.05.6'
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
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('temario-02-n5-n4.md#N5-05')), 'falta referencia editorial canónica N5.05');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('MarugotoStarterWordbook_EN.pdf')), 'falta referencia Marugoto Wordbook');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('Grammar_all.pdf')), 'falta referencia Irodori Starter Grammar');
  assert.ok(targetBatch.sourceRefs.some(s => s.url.includes('MarugotoStarterWordbook_EN.pdf') && s.claims.some(c => /p\. 79.*たくさん/.test(c))), 'たくさん requiere fuente exacta y localizador comprobable');

  // 6. Verificación de lexemas
  for (const lexeme of targetBatch.lexemes) {
    assert.ok(sourceIds.has(lexeme.sourceRef), `${lexeme.id}: sourceRef inexistente`);
    assert.match(lexeme.form, /^[\u3041-\u3096\u30fc]+$/u, `${lexeme.id}: forma fuera del conjunto kana`);
    assert.equal(lexeme.review?.status, 'pending');
  }

  // 7. Verificación de ítems
  for (const item of targetBatch.items) {
    assert.ok(item.id.startsWith('pattern.n5num.'), `${item.id}: prefijo de ítem incorrecto`);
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
  assert.ok(targetBatch.objectives.length > 0, 'debe contener objetivos observables');
  for (const objective of targetBatch.objectives) {
    assert.ok(itemIds.has(objective.itemId), `${objective.id}: itemId inexistente`);
    assert.ok(unitIds.has(objective.unitId), `${objective.id}: unitId inexistente`);
    assert.ok(targetBatch.editorialIds.includes(objective.editorialId), `${objective.id}: editorialId fuera de alcance`);
    assert.equal(objective.modality, 'written-production');
    assert.equal(objective.dimension, 'written-structure-retrieval');
    assert.equal(objective.status, 'draft');
    assert.equal(objective.review?.status, 'draft');
    for (const dependencyId of objective.objectiveDependencies ?? []) {
      assert.ok(objectiveIds.has(dependencyId), `${objective.id}: dependencia de objetivo desconocida ${dependencyId}`);
      assert.ok(targetBatch.lessons.some(l => l.tasks.some(t => t.objectiveId === dependencyId)), `${objective.id}: objetivo prerrequisito sin tarea enseñada`);
      const lesson = targetBatch.lessons.find(l => l.tasks.some(t => t.objectiveId === objective.id));
      const dependencyLesson = targetBatch.lessons.find(l => l.tasks.some(t => t.objectiveId === dependencyId));
      assert.ok((lesson.prerequisiteLessonIds ?? []).includes(dependencyLesson.id), `${objective.id}: falta vínculo de lección prerrequisito ${dependencyLesson.id}`);
    }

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
  const taskObjectiveIds = new Set(targetBatch.lessons.flatMap(l => l.tasks.map(t => t.objectiveId)));
  assert.deepEqual(new Set(targetBatch.objectives.map(o => o.id)), taskObjectiveIds, 'cada objetivo debe tener una tarea y cada tarea un objetivo');
  for (const lesson of targetBatch.lessons) {
    assert.ok(targetBatch.editorialIds.includes(lesson.editorialId));
    assert.equal(lesson.coverStatus, 'pending-selection');
    assert.ok(planLessonIds.has(lesson.id), `${lesson.id}: falta plan de enseñanza previo`);
    assert.ok(lesson.tasks.length > 0, `${lesson.id}: una lección vacía no aporta cobertura evaluada`);
    assert.deepEqual(new Set(lesson.itemIds), new Set(lesson.tasks.map(t => t.itemId)), `${lesson.id}: ítems enseñados deben corresponder a sus tareas`);
    for (const prereqLessonId of lesson.prerequisiteLessonIds ?? []) {
      assert.ok(lessonIds.has(prereqLessonId), `${lesson.id}: lección prerrequisito desconocida ${prereqLessonId}`);
      assert.ok(targetBatch.lessons.findIndex(row => row.id === prereqLessonId) < targetBatch.lessons.findIndex(row => row.id === lesson.id), `${lesson.id}: la lección prerrequisito debe aparecer antes en el orden canónico`);
    }
  }

  // 11. Verificación de planes de enseñanza previa y cobertura de tareas
  assert.equal(targetBatch.teachingPlans.length, 4, 'debe existir un plan de enseñanza por lección');
  for (const plan of targetBatch.teachingPlans) {
    assert.ok(lessonIds.has(plan.lessonId));
    assert.ok(plan.steps.length > 0, `${plan.lessonId}: pasos de enseñanza vacíos`);

    const lesson = targetBatch.lessons.find(l => l.id === plan.lessonId);
    const lessonTaskObjectiveIds = new Set(lesson.tasks.map(t => t.objectiveId));
    const planIntroducedObjectiveIds = new Set(plan.steps.flatMap(s => s.introducedObjectiveIds));

    // GUARDIA COBERTURA PLANES-TAREAS (Enseñanza introducida antes de recuperación)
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
  for (const task of targetBatch.lessons.flatMap(l => l.tasks)) {
    if (targetBatch.objectives.find(o => o.id === task.objectiveId)?.editorialId === 'N5.05.1' && /^\d[\d.]*$/.test(task.stimulus)) {
      assert.ok(Number(task.stimulus.replaceAll('.', '')) <= 10000, `${task.id}: cardinal excede el techo inicial 10.000`);
    }
  }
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
      const phoneDigits = task.stimulus.match(/\b\d{3}-\d{4}-\d{4}\b/)?.[0];
      assert.ok(!(phoneDigits && task.answer === phoneDigits), `${task.id}: una secuencia telefónica idéntica a la respuesta solo mide copia/formato`);

      assert.deepEqual(task.acceptedAnswers, [task.answer, ...task.acceptedVariants], `${task.id}: acceptedAnswers inconsistente`);
      assert.ok(sourceIds.has(task.sourceRef), `${task.id}: sourceRef inexistente`);
      assert.ok(lexemeIds.has(task.lexemeId), `${task.id}: lexemeId inexistente`);

      // Contratos por modalidad y sistema de respuesta
        {
        assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });
        assert.ok(task.acceptedAnswers.every(ans => /^[\u3041-\u3096\u30fc]+$/u.test(ans)), `${task.id}: respuesta no kana`);
        for (const ans of task.acceptedAnswers) {
          allAcceptedAnswersKana.push(ans);
        }
      }

      // Verificación del rango y transferencia dentro del techo inicial
      if (task.id === 'task.n5num.cardinal-compound-2900') {
        assert.equal(task.stimulus, '2.900', 'estímulo debe ser 2.900');
        assert.equal(task.answer, 'にせんきゅうひゃく', '2.900 debe ser にせんきゅうひゃく');
        assert.ok(!task.acceptedAnswers.includes('きゅうせんにひゃく'), '2.900 no debe admitir la respuesta de 9.200');
      }
      if (task.id === 'task.n5num.cardinal-transfer-9200') {
        assert.equal(task.stimulus, '9.200', 'estímulo debe ser 9.200');
        assert.equal(task.answer, 'きゅうせんにひゃく', '9.200 debe ser きゅうせんにひゃく');
        assert.ok(!task.acceptedAnswers.includes('にせんきゅうひゃく'), '9.200 no debe admitir la respuesta de 2.900');
        const transferPlan = targetBatch.teachingPlans.find(p => p.lessonId === lesson.id);
        const transferTeaching = JSON.stringify(transferPlan);
        assert.ok(!transferTeaching.includes(task.answer), 'la combinación de transferencia no debe aparecer modelada literalmente antes de la tarea');
      }

      // Verificación de N5.05.6 precios y たくさん
      if (task.id === 'task.n5num.price-answer-300yen') {
        assert.equal(task.stimulus, '300円', 'estímulo debe ser 300円');
        assert.equal(task.answer, 'さんびゃくえん', '300円 debe ser さんびゃくえん (cardinal enseñado)');
      }
      if (task.id === 'task.n5num.price-answer-2900yen') {
        assert.equal(task.stimulus, '2.900円', 'estímulo debe ser 2.900円');
        assert.equal(task.answer, 'にせんきゅうひゃくえん', '2.900円 debe ser にせんきゅうひゃくえん (compuesto enseñado)');
      }
      if (task.id === 'task.n5num.price-ask-ikura') {
        assert.match(task.stimulus, /tienda.*vendedor.*cortés/i, 'いくら requiere escena cortés que justifique la forma');
        assert.deepEqual(task.acceptedAnswers, ['いくらですか'], 'sin contexto no se admite el fragmento breve いくら');
      }
      if (task.id === 'task.n5num.quantity-takusan') {
        assert.equal(task.answer, 'たくさん', 'たくさん debe ser la respuesta exacta de cuantificación imprecisa');
        assert.ok(!task.acceptedAnswers.some(ans => /\d/.test(ans) || ['ひゃく', 'いちまん', 'にせん'].includes(ans)), 'たくさん no debe admitir valores numéricos exactos');
      }

      const expectedKana = kana([task.stimulus, ...task.acceptedAnswers].join(''));
      assert.equal(
        [...new Set(task.kanaRequirement)].sort().join(''),
        expectedKana,
        `${task.id}: kanaRequirement no coincide exactamente con estímulo + respuestas aceptadas`
      );
    }
  }
  assert.equal(taskIds.size, targetBatch.objectives.length, 'debe haber una tarea independiente por objetivo');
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

    // GUARDIA UNIÓN REAL DE MODALIDAD ESCRITA
    if (req.modality === 'written-production') {
      assert.equal(
        kana(req.kana),
        expectedProductionKana,
        'modalityRequirements[written-production].kana debe coincidir exactamente con la unión real de caracteres kana de las tareas'
      );
    }
  }

  // 15. Alcance y exclusiones documentadas
  assert.ok(targetBatch.scope.included.some(x => /10[.,]000/.test(x) && /cardinal/.test(x)), 'el alcance cardinal debe documentar su techo de 10.000');
  assert.ok(targetBatch.scope.excluded.some(x => /teléfono/.test(x) && /diferida/.test(x)), 'la transcripción telefónica diferida debe quedar explícita');
  assert.ok(!targetBatch.scope.included.some(x => /telef[oó]n/i.test(x)), 'cobertura telefónica debe estar diferida');
  assert.ok(targetBatch.lessons.every(l => l.tasks.every(t => t.id !== 'task.n5num.phone-digit-sequence')), 'no se evalúa transcripción telefónica por copia idéntica');
  for (const excluded of ['contadores', 'つ', '人', '枚', '冊', '本', '個', 'cálculo mental', 'kanji', 'escucha', 'habla', 'escritura manual', 'cero']) {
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
const summary = validateN5NumbersPricesBatch(batch);

// 17. COMPROBACIONES NEGATIVAS FOCALES
// Prueba negativa 1: omisión de objetivo de tarea en introducedObjectiveIds del plan de enseñanza (tarea sin enseñanza)
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.teachingPlans[0].steps[0].introducedObjectiveIds = [
    defectiveBatch.teachingPlans[0].steps[0].introducedObjectiveIds[0]
  ]; // Se omite el segundo objetivo de la lección
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /los objetivos introducidos en los pasos del plan deben cubrir exactamente los objetivos de las tareas de la lección/,
    'Comprobación negativa 1 falló: la guardia debió rechazar un plan que no cubra los objetivos de sus tareas'
  );
}

// Prueba negativa 2: la guardia limita cardinales evaluados al techo inicial
{
  const defectiveBatch = structuredClone(batch);
  const task2900 = defectiveBatch.lessons[0].tasks.find(t => t.id === 'task.n5num.cardinal-compound-2900');
  task2900.answer = 'きゅうせんにひゃく'; // Número transpuesto erróneamente asignado
  task2900.acceptedAnswers = ['きゅうせんにひゃく'];
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /2.900 debe ser にせんきゅうひゃく/,
    'Comprobación negativa 2 falló: la guardia debió rechazar respuesta cardinal transpuesta para estímulo 2.900'
  );
}

// Prueba negativa 10: la cobertura cardinal no puede superar 10.000
{
  const defectiveBatch = structuredClone(batch);
  const task = defectiveBatch.lessons.flatMap(l => l.tasks).find(t => t.id === 'task.n5num.cardinal-transfer-9200');
  task.stimulus = '29.000';
  assert.throws(() => validateN5NumbersPricesBatch(defectiveBatch), /cardinal excede el techo inicial 10.000/, 'La guardia debe rechazar cardinal fuera del rango inicial.');
}

// Prueba negativa 3: rechazar respuesta que copia literalmente una secuencia telefónica
{
  const defectiveBatch = structuredClone(batch);
  const copied = defectiveBatch.lessons[0].tasks[0];
  copied.stimulus = '090-1234-5678'; copied.answer = '090-1234-5678'; copied.acceptedAnswers = [copied.answer]; copied.acceptedVariants = [];
  assert.throws(() => validateN5NumbersPricesBatch(defectiveBatch), /solo mide copia\/formato/, 'La guardia debe rechazar copia literal de una secuencia telefónica.');
}

// Prueba negativa 4: tratamiento de たくさん como número exacto o cálculo aritmético (ej. asignar ひゃく)
{
  const defectiveBatch = structuredClone(batch);
  const takusanTask = defectiveBatch.lessons[3].tasks.find(t => t.id === 'task.n5num.quantity-takusan');
  takusanTask.answer = 'ひゃく'; // Se intenta asignar valor numérico exacto en kana
  takusanTask.acceptedAnswers = ['ひゃく'];
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /たくさん debe ser la respuesta exacta de cuantificación imprecisa/,
    'Comprobación negativa 4 falló: la guardia debió rechazar una cifra numérica como respuesta de たくさん'
  );
}

// Prueba negativa 5: prerrequisitos vacíos (placeholder inválido para runtime)
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.objectives[0].prerequisites = [];
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /prerrequisitos no pueden ser un placeholder vacío para runtime/,
    'Comprobación negativa 5 falló: la guardia debió rechazar un objetivo con prerrequisitos vacíos'
  );
}

// Prueba negativa 6: omisión de caracteres kana en modalityRequirements.written-production
{
  const defectiveBatch = structuredClone(batch);
  const writtenReq = defectiveBatch.modalityRequirements.find(r => r.modality === 'written-production');
  writtenReq.kana = writtenReq.kana.replace('さ', ''); // Omisión intencional de un kana real
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /modalityRequirements\[written-production\]\.kana debe coincidir exactamente con la unión real de caracteres kana de las tareas/,
    'Comprobación negativa 6 falló: la guardia debió rechazar una lista de kana incompleta en written-production'
  );
}

// Prueba negativa 7: inclusión inadvertida de un ID editorial excluido (fuga de contadores N5.05.2)
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.editorialIds.push('N5.05.2');
  assert.throws(
    () => validateN5NumbersPricesBatch(defectiveBatch),
    /debe cubrir exclusivamente los IDs editoriales N5.05.1 y N5.05.6/,
    'Comprobación negativa 7 falló: la guardia debió rechazar la inclusión de contadores N5.05.2'
  );
}

// Prueba negativa 8: elimina dependencia didáctica explícita de precio → cardinal previo
{
  const defectiveBatch = structuredClone(batch);
  defectiveBatch.lessons.find(l => l.id === 'lesson.n5num.price-inquiry-response').prerequisiteLessonIds = [];
  assert.throws(() => validateN5NumbersPricesBatch(defectiveBatch), /falta vínculo de lección prerrequisito/, 'La guardia debe exigir orden cardinal → precio.');
}

// Prueba negativa 9: no aceptar fragmento de いくら en el intercambio cortés
{
  const defectiveBatch = structuredClone(batch);
  const task = defectiveBatch.lessons.flatMap(l => l.tasks).find(t => t.id === 'task.n5num.price-ask-ikura');
  task.acceptedAnswers.push('いくら'); task.acceptedVariants.push('いくら');
  assert.throws(() => validateN5NumbersPricesBatch(defectiveBatch), /sin contexto no se admite el fragmento breve/, 'La guardia debe rechazar variante informal/fragmentaria no contextualizada.');
}

console.log(
  `N5 números y precios guardia focal: OK (${summary.units} unidad, ${summary.lessons} lecciones, ${summary.tasks} tareas, ${summary.objectives} objetivos, ${summary.sources} fuentes, ${summary.prerequisitesTotal} prerrequisitos canónicos kana verificados, ${summary.writtenKanaCount} caracteres kana en unión escrita; 10 comprobaciones negativas superadas).`
);
