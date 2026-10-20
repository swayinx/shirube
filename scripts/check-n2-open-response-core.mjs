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

  const task = catalog.lessons.find(lesson => lesson.tasks.some(task => task.kind === 'reading')).tasks.find(task => task.kind === 'reading');
  const lesson = catalog.lessons.find(lesson => lesson.tasks.includes(task));
  const objective = catalog.objectives.find(objective => objective.id === task.objectiveId);
  const oldTask = { ...task }, oldObjective = { dimension: objective.dimension, modality: objective.modality };
  try {
    Object.assign(task, { kind: 'open-response', prompt: 'Describe la inferencia y cita evidencia.', stimulus: 'Intercambio sintético.', rubricRef: 'rubric.synthetic.v1', modelAnswer: 'Una respuesta modelo.', selfCheckCriteria: ['Identifica una inferencia posible.'], acceptedAnswers: undefined, responseSpec: { language: 'ja', system: 'free-text', input: 'keyboard' } });
    Object.assign(objective, { dimension: 'inferential-comprehension', modality: 'reading' });
    assert.doesNotThrow(() => catalog.validateTaskContract(task));
    assert.equal(catalog.inputModeForResponse(task.responseSpec), 'latin', 'El modo latin deja intacta la composición IME en el conversor actual.');
    assert.equal(convertTypedEdit('', '日本語', 3, 3, catalog.inputModeForResponse(task.responseSpec), 'insertCompositionText', true).value, '日本語');
    assert.equal(labels.dimensionLabels[objective.dimension], 'Comprensión inferencial');
    assert.throws(() => catalog.validateTaskContract({ ...task, acceptedAnswers: ['una respuesta'] }), /Open response/);
    assert.throws(() => catalog.validateTaskContract({ ...task, rubricRef: undefined }), /Open response/);
    assert.throws(() => catalog.validateTaskContract({ ...task, acceptedAnswers: ['respuesta'] }), /Open response/);
    assert.throws(() => catalog.validateTaskContract({ ...task, stimulus: undefined }), /Open response/, 'La respuesta abierta requiere un estímulo o escena textual.');
    assert.throws(() => catalog.validateTaskContract({ ...task, stimulus: '   ' }), /Open response/, 'El estímulo no puede estar vacío.');

    const started = sessionApi.beginLessonPractice(sessionApi.openLesson(sessionApi.freshSession(), lesson.id));
    const submitted = sessionApi.recordAnswer({ ...started, answer: 'Respuesta sintética con IME 日本語' });
    const attempt = submitted.attempts.at(-1);
    assert.equal(attempt.outcome, 'submitted-for-review');
    assert.equal(attempt.objectiveId, objective.id);
    assert.equal(attempt.answer, 'Respuesta sintética con IME 日本語');
    assert.equal(attempt.evaluationVersion, undefined, 'No se ejecuta ni declara una evaluación automática.');
    assert.equal(sessionApi.evaluateAttempt(attempt).outcome, 'submitted-for-review');
    assert.equal(sessionApi.decodeSession(JSON.parse(JSON.stringify(submitted))).attempts.at(-1).outcome, 'submitted-for-review');
    const remapped = JSON.parse(JSON.stringify(submitted));
    remapped.attempts.at(-1).objectiveId = 'objective.historical.before-remap';
    const decodedRemap = sessionApi.decodeSession(remapped);
    assert.equal(decodedRemap.attempts.at(-1).objectiveId, 'objective.historical.before-remap', 'Los intentos históricos conservan el objetivo original aunque la tarea vigente se remapee.');
    const malformedSubmission = JSON.parse(JSON.stringify(submitted));
    malformedSubmission.attempts.at(-1).answer = '  ';
    assert.throws(() => sessionApi.decodeSession(malformedSubmission), /Invalid demo state/, 'El decoder rechaza envíos para revisión vacíos.');
    const omitted = sessionApi.recordAnswer({ ...started, answer: '' }, true);
    assert.equal(omitted.attempts.at(-1).outcome, 'omitted', 'Omitir conserva su outcome y no se transforma en envío a revisión.');
    assert.equal(learningFacts(submitted).independentRecall.some(fact => fact.attemptId === attempt.id), false);
    const report = learningReport(submitted, { objectiveId: objective.id });
    assert.equal(report.counts.submittedForReview, 1);
    assert.equal(report.counts.attempts, 1, 'attempts incluye envíos sin calificar.');
    assert.equal(Object.values(report.counts.support).reduce((sum, count) => sum + count, 0), 0, 'submitted-for-review no se suma a support.');
    assert.equal(report.counts.outcomes.correct + report.counts.outcomes.wrong + report.counts.outcomes.omitted + report.counts.outcomes.redirected, 0);
    assert.equal(report.records[0].includedInRate, false);
    assert.equal(report.rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);
    assert.equal(evidenceForUnit(objective.unitId, submitted).rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);

    const historicalObjective = objective;
    const currentObjective = catalog.objectives.find(candidate => candidate.id !== objective.id);
    assert.ok(currentObjective, 'El fixture debe permitir simular el remapeo de la tarea.');
    task.objectiveId = currentObjective.id;
    task.mode = 'independent';
    const remappedAttempt = { ...attempt, id: 'attempt-remapped-objective', mode: 'independent', assisted: false, outcome: 'correct', objectiveId: historicalObjective.id };
    const legacyAttempt = { ...remappedAttempt, id: 'attempt-v1-without-objective', objectiveId: undefined };
    const remapSession = { ...submitted, attempts: [remappedAttempt, legacyAttempt] };
    const historicalReport = learningReport(remapSession, { objectiveId: historicalObjective.id });
    assert.equal(historicalReport.records.length, 1, 'El reporte atribuye al ID histórico preservado.');
    assert.equal(historicalReport.records[0].objective.id, historicalObjective.id);
    assert.equal(historicalReport.counts.outcomes.correct, 1);
    assert.equal(learningReport(remapSession, { objectiveId: currentObjective.id }).records.length, 1, 'Intentos v1 sin objectiveId usan la tarea actual como fallback.');
    const historicalEvidence = evidenceForObjectives([historicalObjective.id], remapSession).flatMap(row => row.objectives).find(row => row.objectiveId === historicalObjective.id);
    assert.equal(historicalEvidence.total, 1, 'La evidencia conserva la atribución histórica.');
    assert.equal(learningFacts(remapSession).independentRecall.some(fact => fact.attemptId === remappedAttempt.id && fact.objectiveId === historicalObjective.id), true);
    assert.equal(learningFacts(remapSession).independentRecall.some(fact => fact.attemptId === legacyAttempt.id && fact.objectiveId === currentObjective.id), true);
    const unknownHistorical = { ...remappedAttempt, id: 'attempt-unknown-historical', objectiveId: 'objective.removed.from.catalog' };
    const unknownSession = { ...submitted, attempts: [unknownHistorical] };
    assert.equal(learningReport(unknownSession).records.length, 0, 'Un objetivo histórico desconocido no se reasigna al objetivo vigente.');
    assert.equal(evidenceForUnit(objective.unitId, unknownSession).rows.flatMap(row => row.objectives).find(row => row.objectiveId === objective.id).total, 0);
    assert.equal(learningFacts(unknownSession).independentRecall.some(fact => fact.attemptId === unknownHistorical.id), false, 'Un objetivo eliminado no crea recuperación ni dominio.');
    const reviews = reviewOverview(submitted, { now: '2026-10-18T12:00:00.000Z', access: 'preview' });
    assert.equal([...reviews.due, ...reviews.available, ...reviews.blocked].flatMap(group => group.tasks).find(entry => entry.objectiveId === objective.id)?.lastAttempt, undefined);

    const historicalFailure = { ...remappedAttempt, id: 'attempt-review-historical-failure', outcome: 'wrong', at: '2026-10-18T10:00:00.000Z' };
    const legacySuccess = { ...legacyAttempt, id: 'attempt-review-v1-success', outcome: 'correct', at: '2026-10-18T11:00:00.000Z' };
    const reviewRemap = reviewOverview({ ...submitted, attempts: [historicalFailure, legacySuccess] }, { now: '2026-10-18T12:00:00.000Z', access: 'preview' });
    const projectedReviewTasks = [...reviewRemap.due, ...reviewRemap.available, ...reviewRemap.blocked].flatMap(group => group.tasks);
    const historicalReview = projectedReviewTasks.find(entry => entry.objectiveId === historicalObjective.id);
    const currentReview = projectedReviewTasks.find(entry => entry.objectiveId === currentObjective.id);
    assert.equal(historicalReview?.lastAttempt?.outcome, 'wrong', 'reviewOverview mantiene el fallo en el objectiveId histórico después del remapeo.');
    assert.equal(historicalReview?.pendingFailure?.outcome, 'wrong', 'El fallo histórico sigue pendiente para el objetivo anterior.');
    assert.equal(currentReview?.lastAttempt?.outcome, 'correct', 'Solo el intento v1 sin objectiveId usa la tarea vigente.');
    assert.equal(currentReview?.pendingFailure, undefined, 'El acierto v1 no resuelve ni oculta el fallo del objetivo anterior.');
    const unknownReview = reviewOverview({ ...submitted, attempts: [{ ...historicalFailure, objectiveId: 'objective.removed.from.catalog' }] }, { now: '2026-10-18T12:00:00.000Z', access: 'preview' });
    assert.equal([...unknownReview.due, ...unknownReview.available, ...unknownReview.blocked].flatMap(group => group.tasks).some(entry => entry.lastAttempt?.at === historicalFailure.at), false, 'IDs históricos desconocidos no alteran la cola ni se reasignan.');

    const synthetic = { ...objective, id: 'obj.synthetic.open-response', itemId: task.itemId, unitId: 'unit.synthetic.open-response', dimension: 'register-production', modality: 'written-production' };
    const syntheticUnit = { id: synthetic.unitId, title: 'Synthetic', objectiveIds: [synthetic.id] };
    const banks = buildUnitReviews([syntheticUnit], [], [synthetic], catalog.items);
    assert.equal(banks[0].tasks.length, 0, 'Objetivos de respuesta abierta no ingresan a repasos automáticos.');
    assert.equal(banks.at(-1).tasks.length, 0);
    assert.throws(() => buildUnitReviews([syntheticUnit], [], [{ ...synthetic, dimension: 'unsupported-dimension' }], catalog.items), /No review tasks are supported for unit/, 'Dimensiones desconocidas sin policy siguen disparando RangeError.');
  } finally {
    Object.assign(task, oldTask);
    Object.assign(objective, oldObjective);
  }

  const unchanged = sessionApi.freshSession();
  assert.equal(unchanged.version, 1);
  assert.equal(catalog.catalogVersion, 'shirube-course-demo-v2');
  console.log('OK: open-response valida contrato, conserva respuesta append-only como submitted-for-review, decodifica el nuevo outcome, preserva objetivos históricos tras remapeo, atribuye legado v1 por tarea vigente y omite IDs históricos desconocidos sin crear dominio; versiones estables.');
} finally { await server.close(); }
