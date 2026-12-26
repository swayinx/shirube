import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const runtimeCatalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const listeningObjective = {
    id: 'obj.fixture.listening', itemId: 'kana.a', unitId: 'ud.fund.hiragana.vocales', modality: 'listening',
    dimension: 'listening-comprehension', status: 'draft', prerequisites: [], review: { status: 'draft', note: 'Fixture de elegibilidad.' },
  };
  runtimeCatalog.objectives.push(listeningObjective);
  runtimeCatalog.objectiveById.set(listeningObjective.id, listeningObjective);
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
  const media = await server.ssrLoadModule('/src/course/media.ts');
  const report = catalog.validateCatalog();
  const pathReport = eligibility.validateLearningPath();
  assert.equal(report.valid, true, JSON.stringify(report.checks.filter(check => !check.passed)));
  assert.equal(catalog.objectives.filter(objective => objective.review.status === 'approved').length, 0);
  assert.equal(catalog.items.filter(item => item.review.status === 'approved').length, 0);
  assert.equal(pathReport.valid, true, pathReport.errors.join('; '));
  assert.deepEqual(report.prerequisiteCycles, []);
  assert.deepEqual(report.missingReferences, []);
  assert.ok(report.prerequisites.every(edge => edge.passed));

  const empty = sessionApi.freshSession();
  assert.equal(eligibility.learningFacts(empty).introduced.length, 0, 'La sesión nueva no fabrica presentaciones.');
  const versionedTask = runtimeCatalog.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find(value => value.task.evidenceRevision === 2);
  assert.ok(versionedTask, 'el catálogo compacto conserva una revisión de evidencia actualizada.');
  const versionedAttempt = (id, evidenceRevision) => ({
    id, at: '2026-01-01T00:00:00.000Z', lessonId: versionedTask.lesson.id, taskId: versionedTask.task.id,
    itemId: versionedTask.task.itemId, objectiveId: versionedTask.task.objectiveId, kind: versionedTask.task.kind,
    mode: versionedTask.task.mode, answer: 'fixture', outcome: 'correct', assisted: false, correction: false, round: 1,
    ...(evidenceRevision === undefined ? {} : { evidenceRevision }),
  });
  const legacyRevisionFacts = eligibility.learningFacts({ ...sessionApi.freshSession(), attempts: [versionedAttempt('legacy-revision', undefined)] });
  const currentRevisionFacts = eligibility.learningFacts({ ...sessionApi.freshSession(), attempts: [versionedAttempt('current-revision', 2)] });
  assert.equal(legacyRevisionFacts.independentRecall.some(fact => fact.attemptId === 'legacy-revision'), false,
    'un intento histórico sin revisión no habilita prerrequisitos de una tarea revisada.');
  assert.equal(currentRevisionFacts.independentRecall.some(fact => fact.attemptId === 'current-revision'), true,
    'un intento con la revisión vigente sí habilita su hecho de recuperación independiente.');
  const vowels = eligibility.eligibilityForLesson('demo.vowels', empty, { access: 'preview' });
  assert.equal(vowels.eligible, true);
  assert.equal(vowels.newObjectiveIds.length, 5);
  assert.equal(eligibility.eligibilityForLesson('demo.k-row', empty, { access: 'preview' }).eligible, false);
  assert.equal(eligibility.eligibilityForLesson('demo.vowel-words', empty, { access: 'preview' }).eligible, false);
  assert.equal(eligibility.eligibilityForLesson('demo.review-vowels', empty, { access: 'preview' }).eligible, false, 'Un repaso no presenta objetivos por primera vez.');
  assert.equal(eligibility.eligibilityForLesson('demo.vowels', empty, { access: 'published' }).eligible, false);
  assert.equal(eligibility.eligibilityForTask(catalog.lessons[0].tasks[0], empty, { access: 'published' }).newObjectiveIds.length, 0);
  assert.match(eligibility.eligibilityForLesson('demo.vowels', empty, { access: 'preview' }).reasons.join(' '), /borrador/u);

  const baseListeningAudio = media.mediaResources.find(candidate => candidate.id === 'audio.modelo.kana.a');
  assert.ok(baseListeningAudio, 'Fixture necesita un audio local disponible.');
  const listeningAudio = structuredClone(baseListeningAudio);
  listeningAudio.id = 'audio.fixture.listening';
  listeningAudio.uses = ['listening-practice-unverified'];
  listeningAudio.production = { method: 'synthesized', engine: 'fixture', engineVersion: '1', voiceId: 'fixture', voiceVersion: '1' };
  listeningAudio.reviews = {
    asset: { status: 'checked', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Archivo y hash.' },
    didactic: { status: 'checked', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Consigna de escucha.' },
    pronunciation: { status: 'pending', note: 'Pendiente en fixture.' },
  };
  const runtimeMediaCount = media.mediaResources.length;
  media.mediaResources.push(listeningAudio);
  const listeningTask = { id: 'task.fixture.listening', itemId: listeningObjective.itemId, kind: 'short-answer', mode: 'independent', objectiveId: listeningObjective.id,
    responseSpec: { language: 'es', system: 'free-text', input: 'keyboard' }, audioRef: listeningAudio.id };
  const originalItemReview = runtimeCatalog.itemFor('kana.a').review;
  const originalObjectiveStatus = listeningObjective.status;
  const originalObjectiveReview = listeningObjective.review;
  const runtimeLessonCount = runtimeCatalog.lessons.length;
  const mixedAudioLesson = {
    id: 'lesson.fixture.mixed-audio', review: false, introducedObjectiveIds: [],
    tasks: [listeningTask, { ...listeningTask, id: 'task.fixture.listening.missing-audio', audioRef: 'audio.fixture.missing' }],
  };
  runtimeCatalog.lessons.push(mixedAudioLesson);
  runtimeCatalog.lessonById.set(mixedAudioLesson.id, mixedAudioLesson);
  try {
    assert.equal(eligibility.eligibilityForTask(listeningTask, empty, { access: 'preview' }).eligible, true,
      'TTS con pronunciación pendiente permite práctica elegible solo en preview.');
    assert.equal(eligibility.eligibilityForLesson(mixedAudioLesson.id, empty, { access: 'preview' }).eligible, false,
      'La disponibilidad de audio se evalúa para cada tarea antes de habilitar la lección.');
    assert.equal(eligibility.eligibilityForTask(listeningTask, empty, { access: 'published' }).eligible, false,
      'TTS con pronunciación pendiente no habilita tarea publicada.');
    assert.match(eligibility.eligibilityForTask(listeningTask, empty, { access: 'published' }).reasons.join(' '), /preview/u);
    listeningAudio.uses = ['listening-model'];
    assert.equal(eligibility.eligibilityForTask(listeningTask, empty, { access: 'preview' }).eligible, false,
      'listening-model queda bloqueado mientras pronunciation no esté aprobado.');
    listeningAudio.reviews = {
      asset: { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Archivo y hash.' },
      didactic: { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Consigna de escucha.' },
      pronunciation: { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19', scope: 'Pronunciación del audio.' },
    };
    listeningObjective.status = 'published';
    listeningObjective.review = { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19T00:00:00.000Z', scope: ['objective', 'prerequisites'] } as unknown as typeof listeningObjective.review;
    runtimeCatalog.itemFor('kana.a').review = { status: 'approved', reviewer: 'Fixture', reviewedAt: '2026-10-19T00:00:00.000Z', scope: ['meaning', 'source'] };
    assert.equal(eligibility.eligibilityForTask(listeningTask, empty, { access: 'published' }).eligible, true,
      'listening-model aprobado puede abrirse en published si también lo está su objetivo/contenido.');
  } finally {
    runtimeCatalog.lessonById.delete(mixedAudioLesson.id);
    runtimeCatalog.lessons.splice(runtimeLessonCount);
    runtimeCatalog.objectiveById.delete(listeningObjective.id);
    runtimeCatalog.itemFor('kana.a').review = originalItemReview;
    listeningObjective.status = originalObjectiveStatus;
    listeningObjective.review = originalObjectiveReview;
    media.mediaResources.splice(runtimeMediaCount);
  }

  const presented = sessionApi.beginLessonPractice(empty);
  assert.equal(presented.phase, 'practice');
  assert.equal(presented.started, true);
  assert.equal(presented.presentations.length, 1);
  assert.equal(Date.parse(presented.presentations[0].at) > 0, true);
  assert.deepEqual(sessionApi.decodeSession(JSON.parse(JSON.stringify(presented))), presented);
  assert.throws(() => sessionApi.decodeSession({ ...presented, presentations: [presented.presentations[0], presented.presentations[0]] }), TypeError);
  assert.throws(() => sessionApi.decodeSession({ ...presented, presentations: [{ ...presented.presentations[0], objectiveIds: [] }] }), TypeError);
  const reviewStart = sessionApi.beginLessonPractice({ ...empty, lessonIndex: 2 });
  assert.equal(reviewStart.presentations.length, 0, 'Un repaso no registra una primera presentación.');
  assert.deepEqual(eligibility.nextLearningStep(empty, { access: 'preview' }), {
    lessonId: 'demo.vowels', reason: 'Siguiente contenido disponible según sus requisitos declarados. 5 objetivo(s) siguen en borrador; el acceso de vista previa no afirma revisión editorial.', kind: 'learn',
  });
  assert.equal(catalog.didacticUnits.find(unit => unit.lessons.includes(eligibility.nextLearningStep(empty, { access:'preview' }).lessonId))?.coverTone, 'foundation',
    'Sin aplicaciones elegibles, la sugerencia conserva el primer contenido fundacional disponible.');

  const legacy = { ...empty, completed: ['demo.vowels'] };
  delete legacy.presentations;
  const decodedLegacy = sessionApi.decodeSession(JSON.parse(JSON.stringify(legacy)));
  assert.equal(Object.hasOwn(decodedLegacy, 'presentations'), false);
  const legacyFacts = eligibility.learningFacts(decodedLegacy);
  assert.ok(legacyFacts.introduced.every(fact => fact.source === 'legacy-sin-fecha' && fact.at === undefined));
  assert.equal(legacyFacts.independentRecall.length, 0, 'Completar la lección no acredita recuperación independiente.');
  const legacyWords = sessionApi.decodeSession(JSON.parse(JSON.stringify({ ...legacy, completed: ['demo.vowel-words'] })));
  assert.ok(eligibility.learningFacts(legacyWords).introduced.some(fact => fact.objectiveId === 'obj.word.ai.kana-decoding'),
    'La proyección legacy usa lo que la introducción presenta, aunque no sea tarea evaluada.');
  const resumeSession = { ...empty, started: true, lessonIndex: 1, completed: ['demo.vowel-words'] };
  assert.equal(eligibility.nextLearningStep(resumeSession, { access: 'preview' }).kind, 'resume', 'La introducción elegida se puede retomar aunque se repita una lección completada.');
  assert.doesNotMatch(eligibility.nextLearningStep(resumeSession, { access: 'preview' }).reason, /obj\.[\w.-]+/u, 'Los motivos visibles no exponen IDs internos.');
  const activePractice = { ...resumeSession, phase: 'practice' };
  const activeSnapshot = structuredClone(activePractice);
  const blockedPublishedResume = eligibility.nextLearningStep(activePractice, { access: 'published' });
  assert.equal(blockedPublishedResume.kind, 'blocked');
  assert.equal(blockedPublishedResume.lessonId, catalog.lessons[1].id);
  assert.deepEqual(activePractice, { ...resumeSession, phase: 'practice' }, 'La sugerencia no modifica la sesión activa.');
  assert.deepEqual(activePractice, activeSnapshot, 'Las selecciones y bloqueos publicados conservan el snapshot de sesión.');
  assert.equal(eligibility.nextLearningStep(activePractice, { access: 'preview' }).kind, 'resume', 'La vista previa puede reanudar actividad legacy con aviso.');

  const publicationFixture = runtimeCatalog.objectives.find(objective => objective.id === 'obj.kana.a.kana-decoding');
  const sourcePublicationFixture = catalog.objectives.find(objective => objective.id === publicationFixture.id);
  const originalStatus = publicationFixture.status;
  publicationFixture.status = 'published';
  sourcePublicationFixture.status = 'published';
  const invalidPublishedCatalog = catalog.validateCatalog();
  assert.equal(invalidPublishedCatalog.valid, false, 'El validador también rechaza published con revisiones draft.');
  assert.ok(invalidPublishedCatalog.missingReferences.some(reference => reference.includes('published-without-approved-review')));
  const publicationTask = catalog.lessons[0].tasks.find(task => task.objectiveId === publicationFixture.id);
  const unreviewedPublication = eligibility.eligibilityForTask(publicationTask, empty, { access: 'published' });
  assert.equal(unreviewedPublication.eligible, false, 'published con review draft no abre acceso publicado.');
  assert.match(unreviewedPublication.reasons.join(' '), /revisión aprobada/u);
  publicationFixture.status = originalStatus;
  sourcePublicationFixture.status = originalStatus;

  const makeAttempt = (lessonId, task, id, overrides = {}) => ({
    id, at: '2026-10-15T12:00:00.000Z', lessonId, taskId: task.id, itemId: task.itemId,
    kind: task.kind, mode: task.mode, answer: sessionApi.expectedAnswer(catalog.itemFor(task.itemId), task.kind),
    outcome: 'correct', assisted: false, correction: false, round: 0, ...overrides,
  });
  const taskForObjective = (lessonId, objectiveId) => {
    const lesson = catalog.lessons.find(candidate => candidate.id === lessonId);
    const task = lesson.tasks.find(candidate => candidate.objectiveId === objectiveId && candidate.mode === 'independent');
    assert.ok(task, `Falta tarea independiente ${objectiveId} en ${lessonId}`);
    return task;
  };

  const aggregateLesson = runtimeCatalog.lessonById.get('demo.vowel-words');
  const originalAggregateTasks = aggregateLesson.tasks;
  const originalIntroducedObjectiveIds = aggregateLesson.introducedObjectiveIds;
  const aggregateTaskA = originalAggregateTasks.find(task => task.mode !== 'review');
  const aggregateTaskB = originalAggregateTasks.find(task => task.mode !== 'review' && task.objectiveId !== aggregateTaskA.objectiveId);
  assert.ok(aggregateTaskA && aggregateTaskB, 'Fixture A,B,A requiere dos objetivos distintos.');
  const aggregateTaskARepeat = { ...aggregateTaskA, id: 'task.fixture.aggregate-a-repeat' };
  const aggregateTaskAReview = { ...aggregateTaskA, id: 'task.fixture.aggregate-a-review', mode: 'review' };
  const expectedMissingFor = tasks => {
    const expected = new Map();
    for (const task of tasks) for (const requirement of eligibility.eligibilityForTask(task, empty, { access: 'preview' }, aggregateLesson.introducedObjectiveIds).missingPrerequisites) {
      expected.set(`${requirement.objectiveId}:${requirement.modality}:${requirement.reason}`, requirement);
    }
    return [...expected.values()];
  };
  try {
    const firstInsertionTasks = [aggregateTaskA, aggregateTaskB, aggregateTaskARepeat];
    aggregateLesson.tasks = firstInsertionTasks;
    assert.deepEqual(eligibility.eligibilityForLesson(aggregateLesson.id, empty, { access: 'preview' }).missingPrerequisites,
      expectedMissingFor(firstInsertionTasks), 'A,B,A conserva el primer orden de inserción al sobrescribir el último valor.');
    const objectiveModeTasks = [aggregateTaskA, aggregateTaskB, aggregateTaskAReview];
    aggregateLesson.introducedObjectiveIds = [];
    aggregateLesson.tasks = objectiveModeTasks;
    const objectiveModeResult = eligibility.eligibilityForLesson(aggregateLesson.id, empty, { access: 'preview' });
    assert.deepEqual(objectiveModeResult.missingPrerequisites, expectedMissingFor(objectiveModeTasks),
      'El agrupamiento conserva la distinción entre modo de repaso y modos de enseñanza.');
    assert.ok(objectiveModeResult.missingPrerequisites.some(requirement => requirement.objectiveId === aggregateTaskA.objectiveId
      && requirement.reason.includes('Este repaso requiere')), 'El modo de repaso conserva su requisito de presentación.');
  } finally {
    aggregateLesson.tasks = originalAggregateTasks;
    aggregateLesson.introducedObjectiveIds = originalIntroducedObjectiveIds;
  }

  const mutableSession = sessionApi.freshSession();
  assert.equal(eligibility.eligibilityForLesson('demo.k-row', mutableSession, { access: 'preview' }).eligible, false);
  mutableSession.attempts.push(...['a', 'i', 'u', 'e', 'o'].map(reading =>
    makeAttempt('demo.vowels', taskForObjective('demo.vowels', `obj.kana.${reading}.kana-decoding`), `mutation-${reading}`)));
  assert.equal(eligibility.eligibilityForLesson('demo.k-row', mutableSession, { access: 'preview' }).eligible, true,
    'La misma sesión mutada entre llamadas recalcula hechos de aprendizaje.');

  const mutableCatalogSession = sessionApi.freshSession();
  const mutableObjective = runtimeCatalog.objectiveById.get('obj.kana.a.kana-decoding');
  const originalPrerequisites = mutableObjective.prerequisites;
  const beforePrerequisiteMutation = eligibility.eligibilityForLesson('demo.vowels', mutableCatalogSession, { access: 'preview' });
  const beforePrerequisiteMutationJson = JSON.stringify(beforePrerequisiteMutation);
  assert.equal(beforePrerequisiteMutation.missingPrerequisites.length, 0);
  mutableObjective.prerequisites = [{ objectiveId: 'obj.kana.i.kana-decoding', modality: 'reading', relation: 'independent-recall', reason: 'Fixture de mutación de catálogo.' }];
  try {
    assert.deepEqual(eligibility.eligibilityForLesson('demo.vowels', mutableCatalogSession, { access: 'preview' }).missingPrerequisites,
      [{ objectiveId: 'obj.kana.i.kana-decoding', modality: 'reading', reason: 'Fixture de mutación de catálogo. Falta una recuperación independiente observada.' }],
      'La misma identidad de sesión no retiene un resultado antiguo tras mutar el catálogo.');
    assert.equal(JSON.stringify(beforePrerequisiteMutation), beforePrerequisiteMutationJson,
      'Una operación posterior no cambia las salidas completas ya devueltas.');
  } finally {
    mutableObjective.prerequisites = originalPrerequisites;
  }

  const mutablePublicationSession = sessionApi.freshSession();
  const publicationStatusFixture = runtimeCatalog.objectiveById.get('obj.kana.a.kana-decoding');
  const originalPublicationStatus = publicationStatusFixture.status;
  const beforePublicationMutation = eligibility.eligibilityForLesson('demo.vowels', mutablePublicationSession, { access: 'preview' });
  assert.match(beforePublicationMutation.reasons.join(' '), /5 objetivo\(s\) siguen en borrador/u);
  publicationStatusFixture.status = 'published';
  try {
    assert.match(eligibility.eligibilityForLesson('demo.vowels', mutablePublicationSession, { access: 'preview' }).reasons.join(' '),
      /1 objetivo\(s\) todavía requieren revisión aprobada/u, 'La publicación se vuelve a evaluar entre llamadas con la misma sesión.');
  } finally {
    publicationStatusFixture.status = originalPublicationStatus;
  }

  const defensiveSession = sessionApi.freshSession();
  const defensiveBaseline = eligibility.eligibilityForLesson('demo.vowel-words', defensiveSession, { access: 'preview' });
  const defensiveExpected = structuredClone(defensiveBaseline);
  defensiveBaseline.missingPrerequisites[0].reason = 'Mutación del consumidor.';
  defensiveBaseline.newObjectiveIds.push('obj.fixture.external');
  defensiveBaseline.reasons[0] = 'Mutación del consumidor.';
  assert.deepEqual(eligibility.eligibilityForLesson('demo.vowel-words', defensiveSession, { access: 'preview' }), defensiveExpected,
    'Modificar una salida no contamina las copias devueltas en consultas posteriores.');

  const vowelEvidence = { ...empty, attempts: [
    ...['a', 'i', 'u', 'e', 'o'].map(reading => makeAttempt('demo.vowels', taskForObjective('demo.vowels', `obj.kana.${reading}.kana-decoding`), `event-${reading}`)),
  ] };
  const vowelApplication = catalog.lessons.find(lesson => lesson.id === 'demo.vowel-words');
  const wordAiTask = vowelApplication.tasks.find(task => task.objectiveId === 'obj.word.ai.written-form-production');
  assert.equal(eligibility.eligibilityForTask(wordAiTask, { ...empty, attempts: vowelEvidence.attempts.slice(0, 2) }, { access: 'preview' }).eligible, true,
    'Una palabra puede habilitarse por sus propios componentes sin completar F.03.');
  const vowelWordEligibility = eligibility.eligibilityForLesson('demo.vowel-words', vowelEvidence, { access: 'preview' });
  assert.equal(vowelEvidence.completed.length, 0);
  assert.equal(vowelWordEligibility.eligible, true, 'La aplicación no depende de marcar completa la lección previa.');
  assert.ok(vowelWordEligibility.newObjectiveIds.includes('obj.word.ai.written-form-production'));
  const nextAfterVowels = eligibility.nextLearningStep({ ...vowelEvidence, completed: ['demo.vowels'], phase: 'complete', lessonIndex: 0 }, { access: 'preview' });
  assert.equal(nextAfterVowels.lessonId, 'demo.vowel-words');
  assert.equal(nextAfterVowels.kind, 'learn');

  const kEvidence = { ...empty, attempts: [
    ...vowelEvidence.attempts,
    ...['ka', 'ko', 'ke'].map(reading => makeAttempt('demo.k-row', taskForObjective('demo.k-row', `obj.kana.${reading}.kana-decoding`), `event-${reading}`)),
  ] };
  const kWordEligibility = eligibility.eligibilityForLesson('demo.k-words', kEvidence, { access: 'preview' });
  assert.equal(kEvidence.completed.length, 0);
  assert.equal(kWordEligibility.eligible, true, 'La aplicación K no espera a recuperar ki/ku ni cerrar toda la fila.');
  assert.ok(kWordEligibility.newObjectiveIds.includes('obj.word.kao.written-form-production'));

  const vowelIntro = sessionApi.beginLessonPractice(empty);
  const wordsIntro = sessionApi.beginLessonPractice({ ...empty, lessonIndex: 1 });
  const kIntro = sessionApi.beginLessonPractice({ ...empty, lessonIndex: 3 });
  const kWordsIntro = sessionApi.beginLessonPractice({ ...empty, lessonIndex: 4 });
  const samplePresentationFacts = eligibility.learningFacts({ ...empty, presentations: [
    ...vowelIntro.presentations, ...wordsIntro.presentations, ...kIntro.presentations, ...kWordsIntro.presentations,
  ] });
  const sampleIntroduced = new Set(samplePresentationFacts.introduced.map(fact => fact.objectiveId));
  const finalReview = catalog.lessons.find(lesson => lesson.id === 'demo.review-mixed');
  assert.ok(finalReview.tasks.every(task => sampleIntroduced.has(task.objectiveId)),
    'El recorrido presenta todos los objetivos que pregunta el repaso final.');
  assert.ok(sampleIntroduced.has('obj.word.ai.kana-decoding'), 'La lectura de あい consta como presentada en Forms.');
  assert.equal(samplePresentationFacts.independentRecall.some(fact => fact.objectiveId === 'obj.word.ai.kana-decoding'), false,
    'Presentar la lectura de あい no acredita que se haya recuperado independientemente.');
  const reviewWordTask = catalog.lessons.find(lesson => lesson.id === 'demo.review-vowels').tasks.find(task => task.objectiveId === 'obj.word.ie.written-form-production');
  const reviewFacts = { ...empty, presentations: [...vowelIntro.presentations, ...wordsIntro.presentations], attempts: vowelEvidence.attempts };
  assert.equal(eligibility.eligibilityForTask(reviewWordTask, reviewFacts, { access: 'preview' }).eligible, true);

  const helped = makeAttempt('demo.vowels', taskForObjective('demo.vowels', 'obj.kana.a.kana-decoding'), 'event-helped', { assisted: true });
  assert.equal(eligibility.learningFacts({ ...empty, attempts: [helped] }).independentRecall.length, 0);
  const redirected = makeAttempt('demo.review-mixed', catalog.lessons.find(lesson => lesson.id === 'demo.review-mixed').tasks.find(task => task.id === 'review.reading.word.ai'), 'event-redirected', { answer: 'amor', outcome: 'wrong', assisted: false });
  assert.equal(eligibility.learningFacts({ ...empty, attempts: [redirected] }).independentRecall.length, 0, 'El significado redirigido no acredita lectura.');
  assert.notEqual(catalog.objectives.find(objective => objective.id === 'obj.word.ai.kana-decoding').id,
    catalog.objectives.find(objective => objective.id === 'obj.word.ai.lexical-meaning-retrieval').id);
  const aiReadingObjective = catalog.objectives.find(objective => objective.id === 'obj.word.ai.kana-decoding');
  assert.equal(aiReadingObjective?.modality, 'reading', 'La lectura de あい sigue siendo lectura.');
  assert.equal(catalog.objectives.some(objective => objective.itemId === aiReadingObjective?.itemId && objective.modality === 'listening'), false,
    'No se crea escucha para あい por inferirla desde su objetivo de lectura.');

  const reportLine = {
    catalog: report.counts,
    prerequisiteEdges: report.prerequisites.length,
    prerequisitesPassed: report.prerequisites.filter(edge => edge.passed).length,
    cycles: report.prerequisiteCycles.length,
    references: report.missingReferences.length,
    learningPath: pathReport.valid,
    checks: ['fresh-access', 'draft-publication-gate', 'audio-publication-gates', 'task-audio-availability', 'approved-review-publication-gate', 'active-published-block', 'human-readable-resume', 'review-introduction-gate', 'presentation-roundtrip', 'duplicate-presentation-rejected', 'legacy-no-date', 'declared-introductions', 'final-review-intro-coverage', 'assistance-excluded', 'evidence-revision', 'partial-word-applications', 'redirected-meaning-excluded', 'objective-mode-and-A-B-A-order', 'between-call-session-catalog-mutation', 'defensive-output-copies'],
  };
  process.stdout.write(`${JSON.stringify(reportLine, null, 2)}\n`);
} finally {
  await server.close();
}
