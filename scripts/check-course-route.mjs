import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const contentBatchArtifact = JSON.parse(await readFile(new URL('../src/course/content-batches.generated.json', import.meta.url), 'utf8'));
const editorialIndex = JSON.parse(await readFile(new URL('../src/generated/curriculum-index.json', import.meta.url), 'utf8'));
const editorialChapterById = new Map(editorialIndex.flatMap(chapter => chapter.subtopics.map(id => [id, chapter])));
const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-course-route-ssr-cache', envDir: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const runtimeCatalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const fixtureObjective = (id, prerequisites = []) => ({ id, itemId: id, unitId: 'fixture', modality: 'reading', dimension: 'kana-decoding', status: 'draft', prerequisites, review: { status: 'draft', note: 'Fixture.' } });
  const fixtureLesson = (id, { introducedObjectiveIds = [], tasks = [], review = false } = {}) => ({ id, introducedObjectiveIds, tasks, review });
  const fixtureTask = (objectiveId, { mode = 'independent', kind = 'reading' } = {}) => ({ id: `task.${objectiveId}`, objectiveId, mode, kind });
  const edge = (objectiveId, relation = 'independent-recall') => ({ objectiveId, modality: 'reading', relation, reason: 'Fixture.' });
  const targetObjective = fixtureObjective('obj.target', [edge('obj.base')]);
  const baseObjective = fixtureObjective('obj.base');
  const targetLesson = fixtureLesson('target', { tasks: [fixtureTask('obj.target')] });
  const invalidProviders = [
    fixtureLesson('review-provider', { review: true, tasks: [fixtureTask('obj.base')] }),
    fixtureLesson('guided-provider', { tasks: [fixtureTask('obj.base', { mode: 'guided' })] }),
    fixtureLesson('open-provider', { tasks: [fixtureTask('obj.base', { kind: 'open-response' })] }),
  ];
  for (const provider of invalidProviders) assert.throws(
    () => catalog.prerequisiteOrderedPath(['target', provider.id], [targetLesson, provider], [targetObjective, baseObjective]),
    /no curricular independent-recall provider/u,
    `${provider.id} cannot satisfy independent recall`,
  );
  const introTarget = fixtureObjective('obj.intro-target', [edge('obj.base', 'introduced')]);
  assert.throws(() => catalog.prerequisiteOrderedPath(
    ['intro-target'], [fixtureLesson('intro-target', { tasks: [fixtureTask('obj.intro-target')] })], [introTarget, baseObjective],
  ), /no curricular introduced provider/u, 'An existing objective without an introduction is not a provider.');
  const cycleA = fixtureObjective('obj.a', [edge('obj.b', 'introduced')]);
  const cycleB = fixtureObjective('obj.b', [edge('obj.a', 'introduced')]);
  assert.throws(() => catalog.prerequisiteOrderedPath(
    ['lesson.a', 'lesson.b'], [
      fixtureLesson('lesson.a', { introducedObjectiveIds: ['obj.a'], tasks: [fixtureTask('obj.a')] }),
      fixtureLesson('lesson.b', { introducedObjectiveIds: ['obj.b'], tasks: [fixtureTask('obj.b')] }),
    ], [cycleA, cycleB],
  ), /prerequisite cycle/u, 'A real curricular cycle is rejected.');
  const routeObjectiveA = fixtureObjective('obj.route-a', [edge('obj.route-b')]);
  const routeObjectiveB = fixtureObjective('obj.route-b');
  const routeObjectiveC = fixtureObjective('obj.route-c', [edge('obj.route-a', 'introduced')]);
  const routeLessonA = fixtureLesson('lesson.route-a', { introducedObjectiveIds: ['obj.route-a'], tasks: [fixtureTask('obj.route-a')] });
  const dependentProviderB = fixtureLesson('lesson.provider-b-dependent', { tasks: [fixtureTask('obj.route-b'), fixtureTask('obj.route-c')] });
  const freeProviderB = fixtureLesson('lesson.provider-b-free', { tasks: [fixtureTask('obj.route-b')] });
  const alternativeRoute = catalog.prerequisiteOrderedPath(
    [routeLessonA.id, dependentProviderB.id, freeProviderB.id],
    [routeLessonA, dependentProviderB, freeProviderB],
    [routeObjectiveA, routeObjectiveB, routeObjectiveC],
  );
  assert.deepEqual(alternativeRoute, [freeProviderB.id, routeLessonA.id, dependentProviderB.id], 'A free alternative provider avoids a false cycle.');
  assert.deepEqual(catalog.prerequisiteOrderIssues(alternativeRoute, [routeLessonA, dependentProviderB, freeProviderB], [routeObjectiveA, routeObjectiveB, routeObjectiveC]), [], 'The alternative route satisfies every original relation and modality.');
  const orderedFixture = catalog.prerequisiteOrderedPath(
    ['target', 'provider'], [targetLesson, fixtureLesson('provider', { tasks: [fixtureTask('obj.base')] })], [targetObjective, baseObjective],
  );
  assert.deepEqual(orderedFixture, ['provider', 'target']);
  assert.deepEqual(catalog.prerequisiteOrderIssues(orderedFixture, [targetLesson, fixtureLesson('provider', { tasks: [fixtureTask('obj.base')] })], [targetObjective, baseObjective]), []);
  assert.deepEqual(runtimeCatalog.learningPathLessonIds, catalog.learningPathLessonIds, 'Generated route preserves the derived pedagogical order.');
  const externalBank={...fixtureLesson('external-bank',{tasks:[fixtureTask('obj.base')]}),requiredIntroducedObjectiveIds:['obj.base']};
  const externalModel=fixtureLesson('external-model',{introducedObjectiveIds:['obj.base']});
  assert.deepEqual(catalog.prerequisiteOrderedPath(['external-bank','external-model'],[externalBank,externalModel],[baseObjective]),['external-model','external-bank']);
  assert.equal(catalog.prerequisiteOrderIssues(['external-bank','external-model'],[externalBank,externalModel],[baseObjective])[0].kind,'provider-not-before');
  assert.throws(()=>catalog.prerequisiteOrderedPath(['external-bank'],[externalBank],[baseObjective]),/no curricular introduced provider/u);
  assert.deepEqual(catalog.prerequisiteOrderIssues(catalog.learningPathLessonIds, catalog.lessons, catalog.objectives), [], 'Published course route must have a valid earlier provider for every requirement.');
  const publishedPosition = new Map(catalog.learningPathLessonIds.map((id, index) => [id, index]));
  assert.ok(publishedPosition.get('batch.hiragana.g-row') < publishedPosition.get('batch.n5.nominal.lexicon'), 'Kana ga independent recall precedes N5 nominal lexicon.');
  assert.ok(publishedPosition.get('demo.vowels') < publishedPosition.get('batch.n5.nominal.lexicon'), 'Kana i independent recall precedes N5 nominal lexicon.');
  const batch = await server.ssrLoadModule('/src/course/fundamentals-batch.ts');
  const extension = await server.ssrLoadModule('/src/course/kana-extension.ts');
  const yoon = await server.ssrLoadModule('/src/course/yoon-batch.ts');
  const n5 = await server.ssrLoadModule('/src/course/n5-nominal-batch.ts');
  const f07 = await server.ssrLoadModule('/src/course/f07-batch.ts');
  const n5Communication = await server.ssrLoadModule('/src/course/n5-communication-batch.ts');
  const n5Small = await server.ssrLoadModule('/src/course/n5-small-batches.ts');
  const f12 = await server.ssrLoadModule('/src/course/f12-particles-batch.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const { loadCourseDescriptions, loadUnitNotes } = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const { courseRoute, unitRoute } = await server.ssrLoadModule('/src/course/route.ts');
  const { prerequisiteDetails } = await server.ssrLoadModule('/src/course/overview.ts');
  const access = { access: 'preview' };
  const empty = sessionApi.freshSession();
  const fresh = courseRoute(empty, access);
  const descriptions = await loadCourseDescriptions();
  const routeView = await readFile(new URL('../prototipo-ui/course-route.tsx', import.meta.url), 'utf8');
  assert.equal(fresh.units.length, catalog.didacticUnits.length);
  assert.deepEqual(fresh.reviews.map(review => review.id), [...catalog.reviewLessonIds]);
  assert.ok(fresh.units.every(unit => unit.lessons.every(lesson => !catalog.reviewLessonIds.includes(lesson.id))));
  const n502Unit = fresh.units.find(unit => unit.unit.id === 'ud.n5.nominal.polarity');
  const n502Ids = ['batch.n5.nominal.polarity', 'batch.n5.communication.nominal'];
  assert.deepEqual(n502Unit?.unit.lessons, n502Ids, 'Unidad N5.01.2 conserva sus dos actividades curriculares diferenciadas.');
  assert.deepEqual(n502Unit?.lessons.map(lesson => lesson.id), n502Ids, 'Cada control proyecta su lessonId correspondiente en orden.');
  assert.equal(new Set(n502Unit?.lessons.map(lesson => lesson.id)).size, n502Ids.length, 'Las actividades homónimas no se colapsan ni duplican.');
  assert.equal(new Set(n502Ids.map(id => descriptions.lessons[id])).size, n502Ids.length, 'Las descripciones diferidas de las actividades homónimas distinguen su alcance real.');
  assert.ok(fresh.units.every(unit => unit.unit.description === '' && unit.lessons.every(lesson => lesson.description === '')), 'La proyección síncrona omite descripciones y las conserva en el runtime diferido.');
  assert.deepEqual(descriptions.units, Object.fromEntries(catalog.didacticUnits.map(unit => [unit.id, unit.description])));
  assert.deepEqual(descriptions.lessons, Object.fromEntries(catalog.lessons.map(lesson => [lesson.id, lesson.description])));
  assert.match(routeView, /data-lesson-id=\{entry\.id\}/u, 'El control expone el ID estable desde RouteLesson.');
  assert.match(routeView, /aria-describedby=\{descriptionId\}/u, 'El control asocia su descripción visible.');
  assert.equal(fresh.units[0].access.state, 'available');
  assert.equal(fresh.units[1].access.state, 'blocked');
  assert.equal(fresh.units[2].access.state, 'blocked');
  assert.equal(fresh.units[0].progress.state, 'not-started');
  assert.equal(fresh.units[0].editorialStatus, 'draft');
  assert.ok(fresh.units.every(unit => unit.evidenceByObjective.every(evidence => !evidence.introduced.length && !evidence.independentRecall.length && !evidence.attempts.length)));
  assert.ok(fresh.units.every(unit => unit.lessons.every(lesson => lesson.evidenceByObjective.every(evidence => !evidence.introduced.length && !evidence.independentRecall.length && !evidence.attempts.length))));
  assert.deepEqual(fresh.units.slice(3).map(unit => unit.unit.id), [...batch.batchUnits, ...extension.kanaExtensionUnits, ...yoon.yoonEditorialSource.units, ...n5.n5NominalSource.units, ...f07.f07EditorialSource.units, ...n5Communication.n5CommunicationSource.units].map(unit => unit.id).concat('ud.n5.verb-bridge', ...f12.f12EditorialSource.units.map(unit => unit.id), 'ud.fund.hiragana.k-recovery', 'ud.fund.hiragana.k-ko-recovery', 'ud.n4.short-forms.verbs', ...n5Small.buildN5SmallBatches().units.map(unit => unit.id), ...contentBatchArtifact.units.map(unit => unit.id)), 'Las unidades del lote generado se anexan después del prefijo existente, incluido N4.');
  const n5VerbUnit = fresh.units.find(unit => unit.unit.id === 'ud.n5.verb-bridge');
  assert.deepEqual(n5VerbUnit?.unit.editorialIds, ['N5.07.1','N5.07.2','N5.07.3','N5.07.4','N5.08.1','N5.08.2','N5.08.3','N5.08.4','N5.08.5']);
  assert.equal(n5VerbUnit?.unit.lessons.length, 9);
  const n4Unit = fresh.units.find(unit => unit.unit.id === 'ud.n4.short-forms.verbs');
  assert.deepEqual(n4Unit?.unit.editorialIds, ['N4.01.1', 'N4.01.2']);
  assert.equal(n4Unit?.unit.lessons.length, 2);
  assert.equal(n4Unit?.access.state, 'blocked', 'La unidad N4 está bloqueada con sesión inicial vacía.');
  assert.equal(prerequisiteDetails([{ objectiveId: 'obj.kana.ko.kana-decoding', modality: 'reading', reason: 'F.03.2' }])[0].lessonId, 'curriculum.hiragana.ko-recovery', 'El enlace contextual a la base こ prioriza la unidad curricular, aunque el orden histórico mantenga demo.k-row antes.');
  assert.equal(prerequisiteDetails([{ objectiveId: 'obj.kana.ka.kana-decoding', modality: 'reading', reason: 'F.03.2' }])[0].lessonId, 'curriculum.hiragana.k-recovery', 'El enlace contextual a las bases かきくけ prioriza la unidad curricular, sin usar demo.k-row.');
  assert.ok(fresh.units.slice(3,26).every(unit => unit.editorialStatus === 'draft' && unit.unit.parts.every(part => /^N5\./u.test(part.editorialId) ? part.status === 'implemented' : part.status === 'partial')));
  assert.ok(fresh.units.slice(26,33).every(unit => unit.editorialStatus === 'draft' && unit.unit.parts.every(part => part.status === 'implemented')));
  const generatedUnitsById = new Map(contentBatchArtifact.units.map(unit => [unit.id, unit]));
  for (const routedUnit of fresh.units.slice(33)) {
    assert.equal(routedUnit.editorialStatus, 'draft', `${routedUnit.unit.id}: el material nuevo sigue en borrador editorial.`);
    const generatedUnit = generatedUnitsById.get(routedUnit.unit.id);
    if (!generatedUnit) {
      assert.ok(routedUnit.unit.parts.every(part => /^N5\./u.test(part.editorialId) ? part.status === 'implemented' : ['implemented', 'partial', 'planned'].includes(part.status)), `${routedUnit.unit.id}: las partes N5 con dos tareas independientes están implementadas.`);
      continue;
    }
    assert.ok(generatedUnit.parts.every(part => ['implemented', 'partial', 'planned'].includes(part.status)), `${generatedUnit.id}: estados de parte permitidos.`);
    assert.ok(generatedUnit.parts.filter(part => /^N5\./u.test(part.editorialId)).every(part => part.status === 'implemented'), `${generatedUnit.id}: cada parte N5 enlazada queda implementada.`);
    assert.deepEqual(
      routedUnit.unit.parts.map(({ id, status }) => ({ id, status })),
      generatedUnit.parts.map(({ id, status }) => ({ id, status })),
      `${generatedUnit.id}: la ruta conserva los estados de partes del lote generado.`,
    );
  }
  for (const key of ['s','t','n','h','m','y','r','w']) {
    const unit = fresh.units.find(entry => entry.unit.id === `ud.fund.hiragana.${key}`);
    const row = `batch.hiragana.${key}-row`;
    const application = `batch.hiragana.${key}-application`;
    assert.deepEqual(unit.unit.lessons, [row, application], `${unit.unit.id} separa fila y aplicación en orden.`);
    const rowLesson = catalog.lessons.find(lesson => lesson.id === row);
    const appLesson = catalog.lessons.find(lesson => lesson.id === application);
    assert.ok(rowLesson.tasks.every(task => task.itemId.startsWith('kana.')));
    assert.ok(appLesson.tasks.every(task => !task.itemId.startsWith('kana.')));
    assert.ok(unit.lessons.find(lesson => lesson.id === row));
    assert.ok(unit.lessons.find(lesson => lesson.id === application));
  }
  const coverByTarget = new Map((contentBatchArtifact.coverAssignments ?? []).map(cover => [cover.targetId, cover.mediaId]));
  const coverNoteByTarget = new Map((contentBatchArtifact.coverAssignments ?? []).map(cover => [cover.targetId, cover.note]));
  for (const entry of fresh.units) {
    const expectedMediaId = coverByTarget.get(entry.unit.id);
    assert.equal(entry.unit.cover.status, expectedMediaId ? 'selected-preview' : 'pending-selection', `${entry.unit.id}: estado de portada según cover-plan.json`);
    assert.equal(entry.unit.cover.mediaId, expectedMediaId, `${entry.unit.id}: portada seleccionada según cover-plan.json`);
  }
  assert.equal(fresh.units.slice(3).flatMap(unit => unit.unit.cover.mediaId ? [unit.unit.cover.mediaId] : []).length,
    fresh.units.slice(3).filter(unit => coverByTarget.has(unit.unit.id)).length, 'Cada unidad seleccionada del curso proyecta su propia portada.');
  for (const lesson of catalog.lessons.filter(lesson => !lesson.review && coverByTarget.has(lesson.id))) {
    assert.equal(lesson.coverMediaId, coverByTarget.get(lesson.id), `${lesson.id}: portada de lección según cover-plan.json`);
  }

  const covers = fresh.units.map(unit => unit.unit.cover);
  assert.deepEqual(covers.slice(0, 3).map(cover => cover.mediaId), [
    'cover.reference.thematic.ud.fund.hiragana.vocales',
    'cover.reference.thematic.ud.fund.mora-y-vocales-seguidas',
    'cover.reference.thematic.ud.fund.hiragana.k-y-aplicacion',
  ]);
  assert.ok(covers.slice(0, 11).every(cover => cover.status === 'selected-preview' && cover.unique && !('note' in cover)));
  const coverNotes = await Promise.all(fresh.units.slice(0, 11).map(unit => loadUnitNotes(unit.unit.id).then(notes => notes.coverNote)));
  assert.deepEqual(coverNotes, fresh.units.slice(0, 11).map(unit => coverNoteByTarget.get(unit.unit.id)), 'Las notas de portada conservan el plan en la proyección diferida por unidad.');
  assert.ok(fresh.units.slice(11).filter(unit => !coverByTarget.has(unit.unit.id)).every(unit => unit.unit.cover.status === 'pending-selection' && unit.unit.cover.unique && !unit.unit.cover.mediaId), 'Las unidades sin selección mantienen portadas pendientes sin relleno.');
  const d01Route = fresh.units.find(unit => unit.unit.id === 'ud.n5.d01.katakana-usos');
  assert.equal(d01Route?.unit.cover.mediaId, 'cover.reference.thematic.ud.n5.d01.katakana-usos');
  assert.deepEqual(d01Route?.lessons.map(lesson => lesson.coverMediaId), [
    'cover.reference.thematic.batch.n5.d01.l01',
    'cover.reference.thematic.batch.n5.d01.l02',
    'cover.reference.thematic.batch.n5.d01.l03',
    'cover.reference.thematic.batch.n5.d01.l04',
    'cover.reference.thematic.batch.n5.d01.l05',
    'cover.reference.thematic.batch.n5.d01.l06',
    'cover.reference.thematic.batch.n5.d01.l07',
    'cover.reference.thematic.batch.n5.d01.l08',
    'cover.reference.thematic.batch.n5.d01.l09',
  ], 'El panorama y las nueve escenas D01 llegan al recorrido del curso por ID propio.');
  for (const unit of fresh.units) {
    assert.deepEqual(unit.unit.editorialIds, [...new Set(unit.unit.parts.map(part => part.editorialId))]);
    assert.ok(unit.unit.parts.every(part => {
      const chapter = editorialChapterById.get(part.editorialId);
      assert.ok(chapter, `${part.editorialId}: referencia a capítulo editorial existente`);
      assert.equal(part.sourceHref, `${chapter.source}#${chapter.id.replaceAll('.', '-')}`, `${part.editorialId}: enlace al capítulo propietario`);
      return true;
    }));
  }
  assert.ok(fresh.units.every(unit => unit.editorialStatus === 'draft'));
  assert.ok(fresh.units[0].unit.parts.filter(part => part.editorialId.startsWith('F.02.')).every(part => part.status === 'planned' && part.lessonIds.length === 0));
  const kPart = fresh.units[2].unit.parts.find(part => part.id === 'part.f03.2.k-row');
  assert.equal(kPart.status, 'partial');
  const kPartScope = (await loadUnitNotes(fresh.units[2].unit.id)).partScopes[kPart.id];
  assert.match(kPartScope, /Solo か行/u);
  assert.match(kPartScope, /No declara cubiertas.*さ行/u);
  assert.deepEqual(kPart.lessonIds, ['demo.k-row']);
  const kRecoveryUnit = fresh.units.find(unit => unit.unit.id === 'ud.fund.hiragana.k-recovery');
  assert.deepEqual(kRecoveryUnit.unit.lessons, ['curriculum.hiragana.k-recovery']);
  assert.deepEqual(kRecoveryUnit.unit.supportObjectiveIds, ['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding']);
  assert.equal(kRecoveryUnit.unit.cover.status, 'selected-preview');
  assert.equal(kRecoveryUnit.unit.cover.mediaId, 'cover.reference.thematic.ud.fund.hiragana.k-recovery');
  assert.equal(kRecoveryUnit.lessons[0].title, 'か・き・く・け: signos y lectura');
  assert.deepEqual(catalog.lessons.find(lesson => lesson.id === 'curriculum.hiragana.k-recovery').tasks.map(task => task.mode), ['guided','independent','guided','independent','guided','independent','guided','independent']);
  const koUnit = fresh.units.find(unit => unit.unit.id === 'ud.fund.hiragana.k-ko-recovery');
  assert.deepEqual(koUnit.unit.lessons, ['curriculum.hiragana.ko-recovery']);
  assert.deepEqual(koUnit.unit.supportObjectiveIds, ['obj.kana.ko.kana-decoding']);
  assert.equal(koUnit.unit.cover.status, 'pending-selection');
  assert.equal(koUnit.lessons[0].title, 'こ: signo y lectura');
  assert.deepEqual(catalog.lessons.find(lesson => lesson.id === 'curriculum.hiragana.ko-recovery').tasks.map(task => task.mode), ['guided','independent']);
  assert.equal(unitRoute(fresh.units[0].unit.id, empty, access).unit.id, fresh.units[0].unit.id);
  assert.throws(() => unitRoute('unknown-unit', empty, access), RangeError);

  const presentedWords = sessionApi.beginLessonPractice({ ...empty, lessonIndex: 1 });
  const readingEvidence = unitRoute('ud.fund.mora-y-vocales-seguidas', presentedWords, access).lessons[0].evidenceByObjective
    .find(evidence => evidence.objectiveId === 'obj.word.ai.kana-decoding');
  assert.equal(readingEvidence.introduced.length, 1, 'La parte presenta lectura aunque no la evalúe como tarea.');
  assert.equal(readingEvidence.independentRecall.length, 0);

  const completed = courseRoute({ ...empty, completed: ['demo.vowels'] }, access).units[0];
  assert.equal(completed.progress.state, 'completed');
  const replay = sessionApi.openLesson({ ...empty, started: true, phase: 'complete', completed: ['demo.vowels'] }, 'demo.vowels');
  const replayRoute = courseRoute(replay, access).units[0];
  assert.equal(replayRoute.progress.state, 'in-progress', 'Repetir una lección recorrida se muestra como actividad actual.');
  assert.deepEqual(replayRoute.progress.completedLessonIds, ['demo.vowels'], 'La repetición conserva el conteo histórico del tramo.');
  const replayPaused = sessionApi.openLesson(replay, 'demo.k-row');
  const replayPausedRoute = courseRoute(replayPaused, access).units[0];
  assert.equal(replayPausedRoute.progress.state, 'in-progress');
  assert.deepEqual(replayPausedRoute.progress.completedLessonIds, ['demo.vowels'], 'Pausar la repetición no borra la finalización previa.');
  assert.deepEqual(replayPausedRoute.progress.pausedLessonIds, ['demo.vowels']);
  assert.equal(completed.lessons[0].evidenceByObjective.every(evidence => !evidence.independentRecall.length), true,
    'Completar recorrido no fabrica recuperación independiente.');

  const active = sessionApi.beginLessonPractice(empty);
  const paused = sessionApi.openLesson(active, 'demo.k-row');
  const pausedRoute = courseRoute(paused, access);
  assert.deepEqual(pausedRoute.units[0].progress.pausedLessonIds, ['demo.vowels']);
  assert.equal(pausedRoute.units[2].progress.activeLessonId, 'demo.k-row');

  const targetTask = catalog.lessons[0].tasks.find(task => task.mode === 'independent');
  const assistedAttempt = {
    id: 'route-assisted', at: '2026-10-15T12:00:00.000Z', lessonId: 'demo.vowels', taskId: targetTask.id,
    itemId: targetTask.itemId, kind: targetTask.kind, mode: targetTask.mode,
    answer: sessionApi.expectedAnswer(catalog.itemFor(targetTask.itemId), targetTask.kind), outcome: 'correct',
    assisted: true, correction: false, round: 0,
  };
  const assistedRoute = courseRoute({ ...empty, attempts: [assistedAttempt] }, access).units[0].lessons[0];
  const assistedEvidence = assistedRoute.evidenceByObjective.find(evidence => evidence.objectiveId === targetTask.objectiveId);
  assert.equal(assistedEvidence.attempts.length, 1);
  assert.equal(assistedEvidence.independentRecall.length, 0, 'Ayuda se conserva como intento pero no como recuperación independiente.');

  const mutableRouteSession = sessionApi.freshSession();
  courseRoute(mutableRouteSession, access);
  mutableRouteSession.completed.push('demo.vowels');
  const afterCompletionMutation = courseRoute(mutableRouteSession, access).units.flatMap(unit => unit.lessons)
    .find(lesson => lesson.id === 'demo.vowels');
  assert.equal(afterCompletionMutation.progress, 'completed', 'La misma sesión mutada vuelve a proyectar completados.');
  mutableRouteSession.attempts.push(assistedAttempt);
  const afterAttemptMutation = courseRoute(mutableRouteSession, access).units.flatMap(unit => unit.lessons)
    .find(lesson => lesson.id === 'demo.vowels');
  assert.equal(afterAttemptMutation.evidenceByObjective.find(evidence => evidence.objectiveId === targetTask.objectiveId).attempts[0].id,
    assistedAttempt.id, 'La misma sesión y lista de intentos mutadas actualizan la evidencia de ruta.');

  const mutableCatalogLesson = runtimeCatalog.lessonById.get('demo.vowels');
  const originalIntroductions = mutableCatalogLesson.introducedObjectiveIds;
  const changedIntroductions = [...originalIntroductions, 'obj.kana.ka.kana-decoding'];
  const beforeCatalogMutation = courseRoute(mutableRouteSession, access);
  mutableCatalogLesson.introducedObjectiveIds = changedIntroductions;
  try {
    const afterCatalogMutation = courseRoute(mutableRouteSession, access).units.flatMap(unit => unit.lessons)
      .find(lesson => lesson.id === 'demo.vowels');
    assert.ok(afterCatalogMutation.objectiveIds.includes('obj.kana.ka.kana-decoding'),
      'La ruta vuelve a derivar IDs de objetivo desde el catálogo mutado.');
    const defensiveBefore = JSON.stringify(courseRoute(mutableRouteSession, access));
    afterCatalogMutation.objectiveIds.push('obj.fixture.external');
    afterCatalogMutation.evidenceByObjective[0].attempts.push({ id: 'obj.fixture.external' });
    assert.equal(JSON.stringify(courseRoute(mutableRouteSession, access)), defensiveBefore,
      'Mutar una proyección no altera la siguiente salida de ruta.');
  } finally {
    mutableCatalogLesson.introducedObjectiveIds = originalIntroductions;
  }
  assert.ok(beforeCatalogMutation.units.flatMap(unit => unit.lessons).find(lesson => lesson.id === 'demo.vowels')
    .objectiveIds.every(id => id !== 'obj.kana.ka.kana-decoding'));

  const invalidPart = catalog.didacticUnits[0].parts[0];
  const originalHref = invalidPart.sourceHref;
  invalidPart.sourceHref = 'unknown.md#missing';
  const invalidCatalog = catalog.validateCatalog();
  assert.equal(invalidCatalog.valid, false);
  assert.equal(invalidCatalog.checks.find(check => check.id === 'unit-route-data').passed, false);
  invalidPart.sourceHref = originalHref;

  const catalogReport = catalog.validateCatalog();
  assert.equal(catalogReport.valid, true, JSON.stringify(catalogReport.checks.filter(check => !check.passed)));
  process.stdout.write(`${JSON.stringify({ units: fresh.units.map(unit => unit.unit.id), parts: catalogReport.counts.parts, reviews: fresh.reviews.map(review => review.id), checks: ['fresh-route', 'legacy-prefix-preserved', 'batch-units-and-row-application-pairs', 'parts-and-sources', 'preview-covers', 'reviews-separated', 'pause-projection', 'replay-keeps-completion-count', 'help-not-recall', 'completion-not-mastery', 'invalid-catalog-rejected'] }, null, 2)}\n`);
} finally {
  await server.close();
}
