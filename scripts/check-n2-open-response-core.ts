import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const { evidenceForUnit: projectUnitEvidence, evidenceForObjectives } = await server.ssrLoadModule('/src/course/evidence.ts');
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const requirements = new Map(await Promise.all(runtime.didacticUnits.map(async unit => [unit.id, await runtime.loadUnitRequirements(unit.id)])));
  const evidenceForUnit = (unitId, session) => projectUnitEvidence(unitId, session, requirements.get(unitId) ?? []);
  const { learningReport } = await server.ssrLoadModule('/src/course/learning-report.ts');
  const { learningFacts } = await server.ssrLoadModule('/src/course/eligibility.ts');
  const { reviewOverview } = await server.ssrLoadModule('/src/course/reviews.ts');
  const { buildUnitReviews } = await server.ssrLoadModule('/src/course/review-catalog.ts');
  const labels = await server.ssrLoadModule('/src/course/labels.ts');
  const { convertTypedEdit } = await server.ssrLoadModule('/src/learning/input-conversion.ts');

  const task = runtime.lessons.find(lesson => lesson.tasks.some(task => task.kind === 'reading')).tasks.find(task => task.kind === 'reading');
  const lesson = runtime.lessons.find(lesson => lesson.tasks.includes(task));
  const objective = runtime.objectiveById.get(task.objectiveId);
  const oldTask = { ...task }, oldObjective = { dimension: objective.dimension, modality: objective.modality };
  try {
    Object.assign(task, { kind: 'open-response', mode: 'independent', payloadLoading: undefined, prompt: 'Describe la inferencia y cita evidencia.', stimulus: 'Intercambio sintético.', rubricRef: 'rubric.synthetic.v1', modelAnswer: 'Una respuesta modelo.', selfCheckCriteria: ['Identifica una inferencia posible.'], acceptedAnswers: undefined, responseSpec: { language: 'ja', system: 'free-text', input: 'keyboard' } });
    Object.assign(objective, { dimension: 'inferential-comprehension', modality: 'reading' });
    assert.doesNotThrow(() => runtime.validateTaskContract(task));
    assert.equal(runtime.inputModeForResponse(task.responseSpec), 'latin', 'El modo latin deja intacta la composición IME en el conversor actual.');
    assert.equal(convertTypedEdit('', '日本語', 3, 3, runtime.inputModeForResponse(task.responseSpec), 'insertCompositionText', true).value, '日本語');
    assert.equal(labels.dimensionLabels[objective.dimension], 'Comprensión inferencial');
    assert.throws(() => runtime.validateTaskContract({ ...task, acceptedAnswers: ['una respuesta'] }), /Open response/);
    assert.throws(() => runtime.validateTaskContract({ ...task, rubricRef: undefined }), /Open response/);
    assert.throws(() => runtime.validateTaskContract({ ...task, acceptedAnswers: ['respuesta'] }), /Open response/);
    assert.throws(() => runtime.validateTaskContract({ ...task, stimulus: undefined }), /Open response/, 'La respuesta abierta requiere un estímulo o escena textual.');
    assert.throws(() => runtime.validateTaskContract({ ...task, stimulus: '   ' }), /Open response/, 'El estímulo no puede estar vacío.');
    assert.throws(() => runtime.validateTaskContract({ ...task, modelAnswer: undefined }), /Open response/, 'La respuesta modelo forma parte del contrato revisable.');

    const started = sessionApi.beginLessonPractice(sessionApi.openLesson(sessionApi.freshSession(), lesson.id));
    const submitted = sessionApi.recordAnswer({ ...started, answer: 'Respuesta sintética con IME 日本語' });
    const attempt = submitted.attempts.at(-1);
    assert.equal(attempt.outcome, 'submitted-for-review');
    assert.equal(attempt.objectiveId, objective.id);
    assert.equal(attempt.answer, 'Respuesta sintética con IME 日本語');
    assert.equal(attempt.evaluationVersion, undefined, 'No se ejecuta ni declara una evaluación automática.');
    assert.equal('modelAnswer' in attempt, false, 'El modelo queda en el contrato de la tarea, no en el evento enviado.');
    assert.equal('rubricRef' in attempt, false, 'La rúbrica no se adjunta como calificación al evento enviado.');
    assert.equal(sessionApi.evaluateAttempt(attempt).outcome, 'submitted-for-review');
    assert.equal(sessionApi.decodeSession(JSON.parse(JSON.stringify(submitted))).attempts.at(-1).outcome, 'submitted-for-review');
    const roundTrip = sessionApi.decodeSession(JSON.parse(JSON.stringify(submitted))).attempts.at(-1);
    assert.deepEqual([roundTrip.id, roundTrip.at, roundTrip.answer], [attempt.id, attempt.at, attempt.answer], 'Session v1 conserva ID, fecha y respuesta del envío.');
    const malformedSubmission = JSON.parse(JSON.stringify(submitted));
    malformedSubmission.attempts.at(-1).answer = '  ';
    assert.throws(() => sessionApi.decodeSession(malformedSubmission), /Invalid demo state/, 'El decoder rechaza envíos para revisión vacíos.');
    const omitted = sessionApi.recordAnswer({ ...started, answer: '' }, true);
    assert.equal(omitted.attempts.at(-1).outcome, 'omitted', 'Omitir conserva su outcome y no se transforma en envío a revisión.');
    assert.equal(learningFacts(submitted).independentRecall.some(fact => fact.attemptId === attempt.id), false);
    const report = learningReport(submitted, { objectiveId: objective.id });
    assert.equal(report.counts.submittedForReview, 1);
    assert.equal(report.counts.attempts, 1, 'attempts incluye envíos sin calificar.');
    assert.equal((Object.values(report.counts.support) as number[]).reduce((sum, count) => sum + count, 0), 0, 'submitted-for-review no se suma a support.');
    assert.equal(report.counts.outcomes.correct + report.counts.outcomes.wrong + report.counts.outcomes.omitted + report.counts.outcomes.redirected, 0);
    assert.equal(report.records[0].includedInRate, false);
    assert.equal(report.rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);
    assert.equal(evidenceForUnit(objective.unitId, submitted).rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);

    for (const outcome of ['correct', 'wrong', 'redirected']) {
      const historical = { ...attempt, id: `open-legacy-${outcome}`, at: `2026-10-20T10:00:0${['correct','wrong','redirected'].indexOf(outcome)}.000Z`, outcome, mode: 'independent', assisted: false };
      const corrupt = { ...submitted, feedback: outcome, attempts: [...submitted.attempts, historical] };
      const decoded = sessionApi.decodeSession(JSON.parse(JSON.stringify(corrupt)));
      assert.deepEqual(decoded.attempts.map(event => event.id), [...submitted.attempts.map(event => event.id), historical.id], 'Session v1 conserva el prefijo append-only y no pierde intentos previos.');
      assert.equal(decoded.attempts.at(-1).outcome, outcome, 'Session v1 conserva outcomes corruptos o históricos sin reescribirlos.');
      assert.equal(decoded.feedback, 'submitted-for-review', 'La sesión reanudada no presenta un outcome abierto antiguo como éxito o error evaluado.');
      const otherLesson = runtime.lessons.find(candidate => candidate.id !== lesson.id && !candidate.review);
      const paused = sessionApi.openLesson(corrupt, otherLesson.id);
      const resumed = sessionApi.openLesson(sessionApi.decodeSession(JSON.parse(JSON.stringify(paused))), lesson.id);
      assert.equal(resumed.feedback, 'submitted-for-review', 'Reabrir un checkpoint abierto antiguo también proyecta el resultado no calificado.');
      assert.equal(resumed.attempts.at(-1).outcome, outcome, 'Reanudar no reescribe el evento histórico.');
      assert.equal(sessionApi.evaluatedAttempts(decoded).at(-1).outcome, 'submitted-for-review', 'El índice compartido proyecta el mismo resultado no calificado.');
      assert.equal(decoded.attempts.at(-1).id, historical.id);
      assert.equal(decoded.attempts.at(-1).at, historical.at);
      assert.equal(sessionApi.evaluateAttempt(decoded.attempts.at(-1)).outcome, 'submitted-for-review');
      assert.equal(sessionApi.independent(decoded.attempts.at(-1)), false);
      assert.equal(learningFacts(decoded).independentRecall.some(fact => fact.attemptId === historical.id), false);
      const historicalReport = learningReport(decoded, { objectiveId: objective.id });
      assert.equal(historicalReport.records.some(record => record.attempt.id === historical.id), true, 'El informe mantiene visible el intento antiguo.');
      assert.equal(historicalReport.records.find(record => record.attempt.id === historical.id).evaluated.outcome, 'submitted-for-review');
      assert.equal(historicalReport.counts.outcomes.correct, 0);
      assert.equal(historicalReport.counts.submittedForReview, 2);
      assert.equal(evidenceForObjectives([objective.id], decoded).flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);
      const legacyReviews = reviewOverview(decoded, { now: '2026-10-20T12:00:00.000Z', access: 'preview' });
      assert.equal([...legacyReviews.due, ...legacyReviews.available, ...legacyReviews.blocked].flatMap(group => group.tasks).find(entry => entry.objectiveId === objective.id)?.lastAttempt, undefined);
    }

    const unknownHistorical = { ...attempt, id: 'attempt-unknown-historical', objectiveId: 'objective.removed.from.catalog' };
    const unknownSession = { ...submitted, attempts: [unknownHistorical] };
    assert.equal(learningReport(unknownSession).records.length, 0, 'Un objetivo histórico desconocido no se reasigna al objetivo vigente.');
    assert.equal(evidenceForUnit(objective.unitId, unknownSession).rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);
    assert.equal(learningFacts(unknownSession).independentRecall.some(fact => fact.attemptId === unknownHistorical.id), false, 'Un objetivo eliminado no crea recuperación ni dominio.');
    const reviews = reviewOverview(submitted, { now: '2026-10-18T12:00:00.000Z', access: 'preview' });
    assert.equal([...reviews.due, ...reviews.available, ...reviews.blocked].flatMap(group => group.tasks).find(entry => entry.objectiveId === objective.id)?.lastAttempt, undefined);

    const synthetic = { ...objective, id: 'obj.synthetic.open-response', itemId: task.itemId, unitId: 'unit.synthetic.open-response', dimension: 'register-production', modality: 'written-production' };
    const syntheticUnit = { id: synthetic.unitId, title: 'Synthetic', objectiveIds: [synthetic.id] };
    const banks = buildUnitReviews([syntheticUnit], [], [synthetic], runtime.items);
    assert.equal(banks[0].tasks.length, 0, 'Objetivos de respuesta abierta no ingresan a repasos automáticos.');
    assert.equal(banks.at(-1).tasks.length, 0);
    assert.throws(() => buildUnitReviews([syntheticUnit], [], [{ ...synthetic, dimension: 'unsupported-dimension' }], runtime.items), /No review tasks are supported for unit/, 'Dimensiones desconocidas sin policy siguen disparando RangeError.');
  } finally {
    Object.assign(task, oldTask);
    Object.assign(objective, oldObjective);
  }

  const unchanged = sessionApi.freshSession();
  assert.equal(unchanged.version, 1);
  const closedTask = catalog.lessons.flatMap(candidate => candidate.tasks.map(task => ({ lesson: candidate, task }))).find(entry => entry.task.mode === 'independent' && entry.task.kind !== 'open-response');
  const closedStarted = sessionApi.beginLessonPractice(sessionApi.openLesson(sessionApi.freshSession(), closedTask.lesson.id, { taskIndex: closedTask.lesson.tasks.indexOf(closedTask.task) }));
  const closed = sessionApi.recordAnswer({ ...closedStarted, answer: sessionApi.expectedAnswer(runtime.itemFor(closedTask.task.itemId), closedTask.task.kind, closedTask.task) });
  const closedAttempt = closed.attempts.at(-1);
  assert.equal(sessionApi.decodeSession(JSON.parse(JSON.stringify(closed))).attempts.at(-1).outcome, 'correct', 'La tarea cerrada de control conserva el outcome correcto normal.');
  assert.equal(sessionApi.independent(closedAttempt), true);
  assert.equal(learningFacts(closed).independentRecall.some(fact => fact.attemptId === closedAttempt.id), true, 'Una tarea cerrada correcta sigue produciendo recuperación observada.');
  assert.equal(catalog.catalogVersion, 'shirube-course-demo-v2');
  console.log('OK: abiertas conservan Session v1 e intentos corruptos sin puntuación ni repaso; contrato/rúbrica/modelo y control cerrado verificados; versiones e IDs estables.');
} finally { await server.close(); }
