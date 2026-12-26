import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createTemporarySsrServer } from './lib/teaching-source-server.ts';

const reviewPolicy = JSON.parse(await readFile(new URL('../src/course/review-policy.json', import.meta.url), 'utf8'));

const ssr = await createTemporarySsrServer(process.cwd(), 'check-course-reviews');
const { server } = ssr;
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
  const reviewCatalog = await server.ssrLoadModule('/src/course/review-catalog.ts');
  const reviews = await server.ssrLoadModule('/src/course/reviews.ts');
  const payloadContract = await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const generated = reviewCatalog.buildUnitReviews(catalog.didacticUnits, catalog.lessons, catalog.objectives, catalog.items);
  const generatedTasks = generated.flatMap(lesson => lesson.tasks);
  assert.equal(catalog.objectives.length, catalog.didacticUnits.reduce((count, unit) => count + unit.objectiveIds.length, 0), 'Cada objetivo pertenece exactamente a una unidad del catálogo.');
  assert.equal(generated.length, catalog.didacticUnits.length + 1, 'Se genera un banco por unidad y uno transversal.');
  const reviewableObjectives = catalog.objectives.filter(objective => !reviewPolicy.unsupportedReviewExemptions.includes(objective.dimension));
  assert.equal(generatedTasks.length, reviewableObjectives.length * 2, 'Cada objetivo compatible recibe una tarea por unidad y otra para el banco transversal.');
  assert.equal(new Set(generated.map(lesson => lesson.id)).size, generated.length);
  assert.equal(new Set(generatedTasks.map(task => task.id)).size, generatedTasks.length);
  assert.deepEqual(new Set(generated.slice(0, -1).flatMap(lesson => lesson.tasks.map(task => task.objectiveId))), new Set(reviewableObjectives.map(objective => objective.id)));
  assert.deepEqual(new Set(generated.at(-1).tasks.map(task => task.objectiveId)), new Set(reviewableObjectives.map(objective => objective.id)));
  assert.ok(generated.every(lesson => lesson.review && lesson.introducedObjectiveIds.length === 0 && !lesson.coverMediaId && !lesson.coverStatus));
  assert.ok(generatedTasks.every(task => task.mode === 'review' && task.responseSpec.input === 'keyboard'));
  assert.ok(generated.every(lesson => lesson.tasks.every(task => lesson.items.some(item => item.id === task.itemId))));
  assert.ok(generated.every(lesson => !catalog.learningPathLessonIds.includes(lesson.id)), 'Los bancos no se agregan al orden de aprendizaje.');
  assert.deepEqual(catalog.reviewLessonIds.slice(0, 2), ['demo.review-vowels', 'demo.review-mixed'], 'Los repasos anteriores permanecen intactos.');
  assert.ok(generated.every(lesson => catalog.reviewLessonIds.includes(lesson.id)), 'Los bancos nuevos se clasifican por catálogo, sin inferirlo por el ID.');
  assert.ok(generated.slice(0, -1).every(lesson => lesson.reviewForUnitId && catalog.didacticUnits.some(unit => unit.id === lesson.reviewForUnitId)));
  assert.equal(generated.at(-1).id, 'review.all-introduced');
  assert.equal(generated.at(-1).reviewBank, true);
  assert.equal(generated.at(-1).reviewForUnitId, undefined);

  const listeningObjective = { ...catalog.objectives[0], id: 'obj.fixture.listening', modality: 'listening', dimension: 'listening-comprehension' };
  const withListening = reviewCatalog.buildUnitReviews(catalog.didacticUnits, catalog.lessons, [...catalog.objectives, listeningObjective], catalog.items);
  assert.ok(withListening.every(lesson => !lesson.tasks.some(task => task.objectiveId === listeningObjective.id)), 'La escucha queda fuera de los bancos hasta tener plantilla compatible.');

  const flatten = bucket => bucket.flatMap(group => group.tasks);
  const findStatus = (overview, bucket, objectiveId) => flatten(overview[bucket]).find(task => task.objectiveId === objectiveId);
  const allTasks = catalog.lessons.flatMap(lesson => lesson.tasks);
  const simpleObjective = catalog.objectives.find(objective => objective.prerequisites.length === 0 && allTasks.some(task => task.objectiveId === objective.id && task.mode === 'independent'));
  assert.ok(simpleObjective, 'Debe haber un objetivo independiente sin prerrequisitos para el caso base.');
  const sourceTask = allTasks.find(task => task.objectiveId === simpleObjective.id && task.mode === 'independent');
  const sourceLesson = catalog.lessons.find(lesson => lesson.tasks.some(task => task.id === sourceTask.id));
  const empty = sessionApi.freshSession();
  const originalEmpty = JSON.stringify(empty);
  const freshOverview = reviews.reviewOverview(empty, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(flatten(freshOverview.due).length, 0);
  assert.equal(flatten(freshOverview.available).length, 0, 'Una sesión vacía no presenta objetivos.');
  assert.equal(flatten(freshOverview.blocked).length, reviewableObjectives.length, 'Los objetivos con tarea de repaso compatible no presentados aparecen bloqueados.');
  assert.equal(freshOverview.mixedDue, undefined);
  assert.equal(freshOverview.mixedAvailable, undefined);
  assert.deepEqual(freshOverview.dailyQueue, []);
  assert.equal(JSON.stringify(empty), originalEmpty, 'Consultar repasos no muta la sesión.');

  const independentByObjective = new Map();
  for (const lesson of catalog.lessons) for (const task of lesson.tasks) {
    if (!lesson.review && task.mode === 'independent' && !independentByObjective.has(task.objectiveId)) independentByObjective.set(task.objectiveId, { lessonId: lesson.id, task });
  }
  const simpleReviewable = catalog.objectives.filter(objective => !objective.prerequisites.length && independentByObjective.has(objective.id) &&
    !reviewPolicy.unsupportedReviewExemptions.includes(objective.dimension));
  assert.ok(simpleReviewable.length >= 35, 'El fixture necesita suficientes objetivos base para llenar la cola diaria sin prerrequisitos.');
  const makeAttempt = (lessonId, task, id, outcome, at) => ({
    id, at, lessonId, taskId: task.id, itemId: task.itemId, objectiveId: task.objectiveId,
    kind: task.kind, mode: task.mode,
    answer: outcome === 'correct' ? sessionApi.expectedAnswer(catalog.itemFor(task.itemId), task.kind, task) : 'respuesta-inexistente',
    outcome, assisted: false, correction: false, round: 0,
  });
  const bulkAttempts = [...independentByObjective.entries()].map(([objectiveId, source], index) =>
    makeAttempt(source.lessonId, source.task, `review-bulk-correct-${index}`, 'correct', `2026-10-20T10:${String(index % 60).padStart(2, '0')}:00.000Z`));
  for (const [index, objective] of simpleReviewable.slice(0, 35).entries()) {
    const source = independentByObjective.get(objective.id);
    bulkAttempts.push(makeAttempt(source.lessonId, source.task, `review-bulk-failure-${index}`, 'wrong', `2026-10-20T12:${String(index).padStart(2, '0')}:00.000Z`));
  }
  const scaleObjective = simpleReviewable[0];
  const scaleSource = independentByObjective.get(scaleObjective.id);
  bulkAttempts.push(...Array.from({ length: 20_000 }, (_, index) =>
    makeAttempt(scaleSource.lessonId, scaleSource.task, `review-bulk-submitted-${String(index).padStart(5, '0')}`, 'submitted-for-review', '2026-10-20T13:00:00.000Z')));
  const bulkSession = { ...sessionApi.freshSession(), completed: [...catalog.learningPathLessonIds], attempts: bulkAttempts };
  assert.equal(bulkSession.attempts.length, 20_000 + independentByObjective.size + 35, 'La corrida incluye 20.000 eventos sintéticos además de sus casos de repaso.');
  const bulkOverview = reviews.reviewOverview(bulkSession, { now: '2026-10-21T00:00:00.000Z', access: 'preview' });
  assert.equal(flatten(bulkOverview.due).filter(task=>task.dueSource==='observed-failure').length,35,'Los 35 fallos observados siguen completos, separados de los vencimientos calculados.');
  assert.ok(flatten(bulkOverview.due).some(task=>task.dueSource==='scheduler'),'Los aciertos también pueden vencer por FSRS.');
  if(bulkOverview.mixedDue?.tasks.length!==flatten(bulkOverview.due).length) {
    const mixedIds=new Set(bulkOverview.mixedDue?.objectiveIds??[]);
    console.error('Mixed deadline mismatch',JSON.stringify(flatten(bulkOverview.due).filter(task=>!mixedIds.has(task.objectiveId)).map(task=>({id:task.objectiveId,source:task.dueSource,global:runtime.lessonById.get('review.all-introduced').tasks.some(t=>t.objectiveId===task.objectiveId)}))));
  }
  assert.equal(bulkOverview.mixedDue?.tasks.length, flatten(bulkOverview.due).length, 'El banco transversal conserva todos los vencimientos.');
  const beforeDeadlines=reviews.reviewOverview(bulkSession,{now:'2026-10-20T10:00:00.000Z',access:'preview'});
  assert.ok(flatten(beforeDeadlines.available).length>25,'Antes de vencer, los repasos programados permanecen voluntarios sin recortar la lista.');
  assert.ok((beforeDeadlines.mixedAvailable?.tasks.length??0)>25,'La mezcla voluntaria anterior al vencimiento tampoco se recorta.');
  assert.equal(flatten(bulkOverview.dailyQueue).length, reviewPolicy.dailyQueueLimit);
  assert.ok(flatten(bulkOverview.dailyQueue).every(task => task.dueAt), 'Las tareas vencidas se priorizan con su fecha observada o calculada identificada.');
  assert.ok(flatten(bulkOverview.dailyQueue).every((task, index, tasks) => index === 0 || Date.parse(tasks[index - 1].dueAt) <= Date.parse(task.dueAt)));
  assert.ok([...bulkOverview.available, ...bulkOverview.dailyQueue].flatMap(group => group.tasks).some(task => task.lastExposureAt === undefined), 'Las presentaciones legacy siguen sin fecha inventada.');

  const f12Objective = catalog.objectives.find(objective => objective.id === 'obj.pattern.f12.particle-wa.written-structure-retrieval');
  const f12Presentation = { id: 'review-check-f12-presentation', at: '2026-10-15T11:00:00.000Z', lessonId: 'batch.f12.f12-1', objectiveIds: [f12Objective.id], source: 'lesson-introduction' };
  const f12PrerequisiteAttempts = f12Objective.prerequisites.map((edge, index) => {
    const candidate = catalog.lessons.find(lesson => lesson.tasks.some(task => task.objectiveId === edge.objectiveId && task.mode === 'independent'));
    const task = candidate?.tasks.find(value => value.objectiveId === edge.objectiveId && value.mode === 'independent');
    assert.ok(task, `Independent prerequisite task exists: ${edge.objectiveId}`);
    return { id: `review-check-f12-prereq-${index}`, at: `2026-10-15T11:${String(index + 1).padStart(2, '0')}:00.000Z`, lessonId: candidate.id,
      taskId: task.id, itemId: task.itemId, kind: task.kind, mode: task.mode, answer: sessionApi.expectedAnswer(catalog.itemFor(task.itemId), task.kind),
      outcome: 'correct', assisted: false, correction: false, round: 0 };
  });
  const unpresentedF12 = reviews.reviewOverview({ ...empty, attempts: f12PrerequisiteAttempts }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.ok(!unpresentedF12.mixedAvailable?.objectiveIds.includes(f12Objective.id), 'Prerequisites without presentation do not enter the mixed queue.');
  const presentedF12 = reviews.reviewOverview({ ...empty, presentations: [f12Presentation], attempts: f12PrerequisiteAttempts }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  const mixedF12 = presentedF12.mixedAvailable?.tasks.find(task => task.objectiveId === f12Objective.id);
  assert.equal(mixedF12?.taskId, `review.all.${f12Objective.id}`, 'The mixed queue retains its stable task ID.');
  const globalF12 = generated.at(-1).tasks.find(task => task.objectiveId === f12Objective.id);
  assert.equal(globalF12.id, mixedF12.taskId);
  assert.equal(globalF12.itemId, f12Objective.itemId);
  assert.equal(globalF12.payloadLoading, 'deferred');
  const f12Payload = await payloadContract.loadLessonPayload('review.unit.ud.fund.f12-1');
  const resolvedTask = payloadContract.taskFromLessonPayload(f12Payload, globalF12);
  assert.equal(resolvedTask.id, globalF12.id, 'Payload hydration does not replace the Session v1 task identity.');
  assert.equal(resolvedTask.objectiveId, f12Objective.id);
  assert.equal(resolvedTask.itemId, globalF12.itemId);
  assert.throws(() => payloadContract.taskFromLessonPayload(f12Payload, { ...globalF12, objectiveId: 'obj.wrong' }), /identity failure/);
  assert.equal(JSON.stringify(empty), originalEmpty, 'Eligibility checks and payload errors do not mutate the source session.');

  const intro = { id: 'review-check-presentation', at: '2026-10-15T11:00:00.000Z', lessonId: sourceLesson.id,
    objectiveIds: [simpleObjective.id], source: 'lesson-introduction' };
  const wrong = { id: 'review-check-wrong', at: '2026-10-15T11:01:00.000Z', lessonId: sourceLesson.id,
    taskId: sourceTask.id, itemId: sourceTask.itemId, kind: sourceTask.kind, mode: sourceTask.mode,
    answer: 'respuesta deliberadamente incorrecta', outcome: 'wrong', assisted: false, correction: false, round: 0 };
  const failed = { ...empty, presentations: [intro], attempts: [wrong] };
  const failedBefore = JSON.stringify(failed);
  const failureOverview = reviews.reviewOverview(failed, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  const due = findStatus(failureOverview, 'due', simpleObjective.id);
  assert.ok(due, 'Un fallo real es prioritario inmediatamente.');
  assert.equal(due.dueAt, wrong.at, 'La fecha due es la observada, no una fecha calculada.');
  assert.equal(due.lastExposureAt, intro.at, 'La última exposición viene de una presentación real.');
  assert.deepEqual(due.pendingFailure, { at: wrong.at, outcome: 'wrong', assisted: false, correction: false });
  assert.equal(findStatus(failureOverview, 'available', simpleObjective.id), undefined, 'Due y available son disjuntos por objetivo.');
  assert.ok(failureOverview.mixedDue?.objectiveIds.includes(simpleObjective.id));
  assert.equal(failureOverview.mixedDue?.lessonId, 'review.all-introduced');
  assert.ok(failureOverview.mixedDue?.taskIds.includes(`review.all.${simpleObjective.id}`));
  assert.ok(!failureOverview.mixedAvailable?.objectiveIds.includes(simpleObjective.id));
  assert.equal(JSON.stringify(failed), failedBefore, 'La cola no muta ni reescribe intentos.');
  const publishedOverview = reviews.reviewOverview(failed, { now: '2026-10-15T12:00:00.000Z', access: 'published' });
  assert.equal(findStatus(publishedOverview, 'due', simpleObjective.id), undefined, 'La vista publicada bloquea objetivos draft.');
  assert.ok(findStatus(publishedOverview, 'blocked', simpleObjective.id)?.reason.includes('Publicación bloqueada'));

  const aidedCorrect = { ...wrong, id: 'review-check-aided-correct', at: '2026-10-15T11:02:00.000Z', answer: sessionApi.expectedAnswer(catalog.itemFor(sourceTask.itemId), sourceTask.kind), outcome: 'correct', assisted: true };
  const stillDue = reviews.reviewOverview({ ...failed, attempts: [wrong, aidedCorrect] }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  const aidedStillDue = findStatus(stillDue, 'due', simpleObjective.id);
  assert.ok(aidedStillDue, 'Un acierto con apoyo no resuelve el fallo pendiente.');
  assert.deepEqual(aidedStillDue.lastAttempt, { at: aidedCorrect.at, outcome: 'correct', assisted: true, correction: false, independent: false });
  assert.equal(aidedStillDue.pendingFailure?.outcome, 'wrong');

  const independentCorrect = { ...aidedCorrect, id: 'review-check-independent-correct', at: '2026-10-15T10:59:00.000Z', assisted: false };
  const resolvedByOrder = reviews.reviewOverview({ ...failed, attempts: [wrong, independentCorrect] }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(findStatus(resolvedByOrder,'due',simpleObjective.id)?.pendingFailure,undefined,'El orden append-only resuelve el fallo aunque el reloj regrese.');
  assert.equal(findStatus(resolvedByOrder,'due',simpleObjective.id)?.dueSource,'scheduler','Resolver el fallo no borra un vencimiento FSRS.');
  assert.ok(resolvedByOrder.mixedDue?.objectiveIds.includes(simpleObjective.id));
  assert.ok(!resolvedByOrder.mixedAvailable?.objectiveIds.includes(simpleObjective.id));

  const mutableReviewSession = { ...failed, attempts: [wrong] };
  const mutableReviewAttempts = mutableReviewSession.attempts;
  reviews.reviewOverview(mutableReviewSession, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  mutableReviewAttempts.push(independentCorrect);
  const afterReviewMutation = reviews.reviewOverview(mutableReviewSession, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(findStatus(afterReviewMutation, 'due', simpleObjective.id)?.pendingFailure, undefined,
    'Repasos vuelve a evaluar la misma sesión y lista mutadas entre consultas.');
  assert.equal(findStatus(afterReviewMutation, 'due', simpleObjective.id)?.lastAttemptAt, independentCorrect.at);

  const secondObjective = simpleReviewable.find(objective => objective.id !== simpleObjective.id);
  const secondSource = independentByObjective.get(secondObjective.id);
  const secondWrong = makeAttempt(secondSource.lessonId, secondSource.task, 'review-check-interleaved-b', 'wrong', '2026-10-15T11:03:00.000Z');
  const finalCorrectA = { ...independentCorrect, id: 'review-check-interleaved-a-last', at: '2026-10-15T11:04:00.000Z' };
  const interleaved = reviews.reviewOverview({
    ...failed,
    presentations: [...failed.presentations, { ...intro, id: 'review-check-interleaved-b-intro', lessonId: secondSource.lessonId,
      objectiveIds: [secondObjective.id], at: '2026-10-15T11:00:30.000Z' }],
    attempts: [wrong, secondWrong, finalCorrectA],
  }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(findStatus(interleaved, 'due', simpleObjective.id)?.lastAttemptAt, finalCorrectA.at,
    'La secuencia A,B,A conserva la última aparición para A.');
  assert.equal(findStatus(interleaved, 'due', secondObjective.id)?.lastAttemptAt, secondWrong.at,
    'La secuencia A,B,A conserva también B sin desplazar su estado.');
  const failAfterCorrectWithOldClock = reviews.reviewOverview({ ...failed, attempts: [independentCorrect, { ...wrong, id: 'review-check-later-failure', at: '2026-10-15T09:00:00.000Z' }] }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.ok(findStatus(failAfterCorrectWithOldClock, 'due', simpleObjective.id), 'Un fallo anexado después sigue pendiente aunque su timestamp sea anterior.');

  const revisedSource = runtime.lessons.flatMap(lesson => lesson.tasks.map(task => ({ lesson, task })))
    .find(({ lesson, task }) => !lesson.review && task.evidenceRevision === 2 && task.mode === 'independent' && task.kind === 'short-answer'
      && runtime.objectiveById.get(task.objectiveId)?.prerequisites.length === 0);
  assert.ok(revisedSource, 'Hay una tarea original de respuesta breve con revisión de evidencia 2.');
  const revisedObjective = runtime.objectiveById.get(revisedSource.task.objectiveId);
  const revisedIntro = { ...intro, lessonId: revisedSource.lesson.id, objectiveIds: [revisedObjective.id] };
  const revisedAttempt = (id, outcome, at, evidenceRevision?: number) => ({
    id, at, lessonId: revisedSource.lesson.id, taskId: revisedSource.task.id, itemId: revisedSource.task.itemId,
    objectiveId: revisedObjective.id, kind: revisedSource.task.kind, mode: revisedSource.task.mode,
    answer: outcome === 'correct' ? 'respuesta correcta' : 'respuesta incorrecta', outcome,
    assisted: false, correction: false, round: 0, ...(evidenceRevision === undefined ? {} : { evidenceRevision }),
  });
  const revisedFailure = revisedAttempt('review-check-revision-failure', 'wrong', '2026-10-15T11:01:00.000Z', 2);
  const obsoleteSuccess = revisedAttempt('review-check-obsolete-success', 'correct', '2026-10-15T11:02:00.000Z');
  const obsoleteCannotResolve = reviews.reviewOverview({ ...empty, presentations: [revisedIntro], attempts: [revisedFailure, obsoleteSuccess] },
    { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  const stillDueAfterObsolete = findStatus(obsoleteCannotResolve, 'due', revisedObjective.id);
  assert.ok(stillDueAfterObsolete, 'Un acierto de la revisión anterior no resuelve un fallo del estímulo actual.');
  assert.equal(stillDueAfterObsolete.lastAttempt?.at, revisedFailure.at, 'Repasos omite intentos de revisiones antiguas al proyectar el último intento.');
  assert.equal(stillDueAfterObsolete.lastIndependentRecallAt, undefined, 'No se inventa una fecha de recuperación vigente.');
  const currentSuccess = revisedAttempt('review-check-current-success', 'correct', '2026-10-15T11:03:00.000Z', 2);
  const resolvedByCurrent = reviews.reviewOverview({ ...empty, presentations: [revisedIntro], attempts: [revisedFailure, currentSuccess] },
    { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(findStatus(resolvedByCurrent, 'due', revisedObjective.id)?.pendingFailure, undefined, 'Un acierto independiente de la revisión vigente sí resuelve el fallo observado.');
  assert.equal(findStatus(resolvedByCurrent, 'due', revisedObjective.id)?.dueSource,'scheduler');

  const omitted = { ...wrong, id: 'review-check-omitted', at: '2026-10-15T11:03:00.000Z', answer: '', outcome: 'omitted' };
  const omittedOverview = reviews.reviewOverview({ ...failed, attempts: [omitted] }, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.ok(findStatus(omittedOverview, 'due', simpleObjective.id), 'Una omisión voluntaria real también queda priorizada.');

  const objectiveWithPrerequisite = catalog.objectives.find(objective => objective.prerequisites.length > 0);
  assert.ok(objectiveWithPrerequisite);
  const prereqTask = generatedTasks.find(task => task.objectiveId === objectiveWithPrerequisite.id);
  const partial = { ...empty, presentations: [{ ...intro, id: 'review-check-partial', objectiveIds: [objectiveWithPrerequisite.id] }] };
  const partialOverview = reviews.reviewOverview(partial, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.ok(findStatus(partialOverview, 'blocked', objectiveWithPrerequisite.id)?.missingPrerequisites.length > 0, 'Los requisitos se filtran por tarea/objetivo.');
  assert.equal(findStatus(partialOverview, 'available', objectiveWithPrerequisite.id), undefined);
  assert.equal(prereqTask.mode, 'review');

  const redirectTask = catalog.lessons.find(lesson => lesson.id === 'demo.review-mixed').tasks.find(task => task.itemId === 'word.ai' && task.kind === 'reading');
  assert.ok(redirectTask, 'La muestra histórica conserva la consigna que permite comprobar la reclasificación.');
  const redirectLesson = catalog.lessons.find(lesson => lesson.tasks.some(task => task.id === redirectTask.id));
  const meaningAnswer = catalog.itemFor('word.ai').meaning;
  const vowelLesson = catalog.lessons.find(lesson => lesson.id === 'demo.vowels');
  const vowelAttempts = ['kana.a', 'kana.i'].map((itemId, index) => {
    const task = vowelLesson.tasks.find(candidate => candidate.itemId === itemId && candidate.mode === 'independent');
    return { id: `review-check-prerequisite-${index}`, at: `2026-10-15T11:0${index + 1}:00.000Z`, lessonId: vowelLesson.id,
      taskId: task.id, itemId: task.itemId, kind: task.kind, mode: task.mode,
      answer: sessionApi.expectedAnswer(catalog.itemFor(task.itemId), task.kind), outcome: 'correct', assisted: false, correction: false, round: 0 };
  });
  const redirectedAttempt = { id: 'review-check-redirect', at: '2026-10-15T11:04:00.000Z', lessonId: redirectLesson.id,
    taskId: redirectTask.id, itemId: redirectTask.itemId, kind: redirectTask.kind, mode: redirectTask.mode,
    answer: meaningAnswer, outcome: 'wrong', assisted: false, correction: false, round: 0 };
  const redirectSession = { ...empty, presentations: [
    { ...intro, id: 'review-check-vowels-intro', lessonId: 'demo.vowels', objectiveIds: catalog.lessons.find(lesson => lesson.id === 'demo.vowels').introducedObjectiveIds },
    { ...intro, id: 'review-check-word-intro', lessonId: 'demo.vowel-words', objectiveIds: catalog.lessons.find(lesson => lesson.id === 'demo.vowel-words').introducedObjectiveIds },
  ], attempts: [...vowelAttempts, redirectedAttempt] };
  const redirectedOverview = reviews.reviewOverview(redirectSession, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  assert.equal(findStatus(redirectedOverview, 'due', 'obj.word.ai.kana-decoding'), undefined, 'La lectura redirigida no se vuelve fallo curricular.');
  const redirectedStatus = findStatus(redirectedOverview, 'available', 'obj.word.ai.kana-decoding');
  assert.ok(redirectedStatus, 'Una redirección deja la tarea disponible voluntariamente.');
  assert.equal(redirectedStatus.lastAttempt?.outcome, 'redirected');
  assert.equal(redirectedStatus.lastAttempt?.independent, false);
  assert.ok(redirectedOverview.mixedAvailable?.objectiveIds.includes('obj.word.ai.kana-decoding'));

  const unitFiltered = reviews.reviewOverview(redirectSession, { now: '2026-10-15T12:00:00.000Z', access: 'preview', unitId: simpleObjective.unitId });
  assert.ok(unitFiltered.mixedAvailable?.tasks.every(task => catalog.objectives.find(objective => objective.id === task.objectiveId).unitId === simpleObjective.unitId), 'El filtro de unidad también limita el banco transversal.');

  const legacyObjective = simpleObjective;
  const legacyLesson = sourceLesson;
  const legacy = { ...empty, completed: [legacyLesson.id] };
  const legacyOverview = reviews.reviewOverview(legacy, { now: '2026-10-15T12:00:00.000Z', access: 'preview' });
  const legacyStatus = findStatus(legacyOverview, 'available', legacyObjective.id);
  assert.ok(legacyStatus, 'El legado puede habilitar objetivos de lecciones terminadas.');
  assert.equal(legacyStatus.lastExposureAt, undefined, 'El legado no inventa fechas de presentación.');

  const report = {
    valid: true,
    counts: { objectives: catalog.objectives.length, unitReviewLessons: generated.length - 1, globalReviewLessons: 1, reviewTasks: generatedTasks.length },
    checks: ['review-per-unit', 'global-mixed-bank', 'all-objectives-covered-once-per-bank', 'original-reviews-preserved', 'not-in-learning-path', 'empty-session-blocked', 'append-order-failure-resolution', 'assisted-does-not-resolve', 'evidence-revision', 'omission-priority', 'partial-prerequisites', 'published-draft-gate', 'redirect-remains-voluntary', 'mixed-queue-unit-filter', 'daily-queue-25-cap-with-20000-events', 'due-and-available-queues-untruncated', 'legacy-no-fabricated-date', 'read-only-projection', 'f12-presentation-gate', 'f12-payload-task-objective-item-identity', 'f12-payload-identity-failure'],
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} finally {
  await ssr.close();
}
