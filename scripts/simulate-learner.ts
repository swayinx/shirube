import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
});
const levels = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const levelOption = process.argv.indexOf('--level');
const requestedLevel = levelOption < 0 ? undefined : process.argv[levelOption + 1];
if (levelOption >= 0 && (!requestedLevel || !levels.includes(requestedLevel))) throw new Error('--level requiere F, N5, N4, N3, N2 o N1.');
const maxLevelIndex = requestedLevel === undefined ? levels.length - 1 : levels.indexOf(requestedLevel);
const levelIndexFor = lesson => {
  const match = /^(F|N[1-5])\./u.exec(lesson.reference);
  return match ? levels.indexOf(match[1]) : -1;
};

try {
  const [catalog, eligibility, sessionApi, payloadApi, teachingIndex, media, texts] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog-runtime.ts'),
    server.ssrLoadModule('/src/course/eligibility.ts'),
    server.ssrLoadModule('/src/course/session.ts'),
    server.ssrLoadModule('/src/course/lesson-payload-contract.ts'),
    server.ssrLoadModule('/src/course/teaching-index.ts'),
    server.ssrLoadModule('/src/course/media.ts'),
    server.ssrLoadModule('/src/course/texts.ts'),
  ]);
  const lessonById = new Map(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const route = catalog.learningPathLessonIds
    .map(id => lessonById.get(id))
    .filter(lesson => lesson && !lesson.review && levelIndexFor(lesson) >= 0 && levelIndexFor(lesson) <= maxLevelIndex);
  assert.ok(route.length > 0, `${requestedLevel ? `F–${requestedLevel}` : 'All published levels'} preview route is empty.`);
  const previousRoute = requestedLevel ? route.filter(lesson => levelIndexFor(lesson) < maxLevelIndex) : [];
  const requestedRoute = requestedLevel ? route.filter(lesson => levelIndexFor(lesson) === maxLevelIndex) : [];

  const access = { access: 'preview' };
  let state = sessionApi.freshSession();
  let taskCount = 0;
  let openResponseCount = 0;
  let skippedPlannedAudioCount = 0;
  let priorSnapshot;
  const remaining = new Set(route.map(lesson => lesson.id));
  const routeLabel = requestedLevel ? `F–${requestedLevel}` : 'curso completo';
  const plannedAudioHold = (task, result) => {
    if (result.missingPrerequisites.length) return false;
    if (catalog.objectiveById.get(task.objectiveId)?.dimension !== 'listening-comprehension') return false;
    const audioRefs = task.textRef ? texts.textAudioRefsFor(task.textRef) : task.audioRef ? [task.audioRef] : [];
    if (!audioRefs.length) return false;
    return audioRefs.every(audioRef => {
      const resource = media.mediaResources.find(candidate => candidate.id === audioRef);
      return resource?.kind === 'audio' && resource.status === 'planned' && resource.plannedReason?.trim();
    });
  };
  const canSimulateLesson = (lesson, state, access) => lesson.tasks.every(task => {
    const result = eligibility.eligibilityForTask(task, state, access, lesson.introducedObjectiveIds);
    return result.eligible || plannedAudioHold(task, result);
  });
  while (remaining.size) {
    if (!priorSnapshot && previousRoute.length && requestedRoute.length && previousRoute.every(lesson => !remaining.has(lesson.id))) {
      assert.ok(previousRoute.every(lesson => state.completed.includes(lesson.id)), `El snapshot previo a ${requestedLevel} solo se crea tras completar todos sus niveles anteriores.`);
      assert.equal(state.phase, 'complete', `El snapshot previo a ${requestedLevel} debe partir del cierre de una lección.`);
      const snapshot = sessionApi.decodeSession(structuredClone(state));
      assert.ok(previousRoute.every(lesson => snapshot.completed.includes(lesson.id)), `El snapshot previo a ${requestedLevel} conserva las lecciones completadas.`);
      const snapshotIntroductions = new Set(eligibility.learningFacts(snapshot).introduced.map(fact => fact.objectiveId));
      const previousObjectiveIds = new Set(previousRoute.flatMap(lesson => lesson.introducedObjectiveIds));
      assert.ok([...previousObjectiveIds].every(id => snapshotIntroductions.has(id)), `El snapshot previo a ${requestedLevel} conserva los objetivos presentados.`);
      state = snapshot;
      priorSnapshot = {
        levels: levels.filter(level => previousRoute.some(lesson => levels[levelIndexFor(lesson)] === level)),
        lessons: previousRoute.length,
      };
    }
    const candidates = !priorSnapshot && previousRoute.length && requestedRoute.length ? previousRoute : route;
    const lesson = candidates.find(candidate => remaining.has(candidate.id) && canSimulateLesson(candidate, state, access));
    if (!lesson) {
      const blocked = candidates.find(candidate => remaining.has(candidate.id));
      const lessonEligibility = eligibility.eligibilityForLesson(blocked.id, state, access);
      const blockedTasks = blocked.tasks.map(task => [task.id, eligibility.eligibilityForTask(task, state, access, blocked.introducedObjectiveIds)])
        .filter(([, result]) => !result.eligible)
        .map(([taskId, result]) => `${taskId}: ${result.reasons.join(', ')}`);
      assert.fail(`Fixture sintético: tras ${route.length - remaining.size} lecciones y ${taskCount} respuestas correctas no queda una lección de ${routeLabel} simulable; ${blocked.id}: ${[...lessonEligibility.reasons, ...blockedTasks].join(' | ')}`);
    }
    remaining.delete(lesson.id);
    assert.ok(canSimulateLesson(lesson, state, access), `${lesson.id} became blocked before opening.`);

    state = sessionApi.openLesson(state, lesson.id);
    const plan = teachingIndex.teachingIndexForLesson(lesson.id);
    let advances = 0;
    while (state.phase === 'intro') {
      const next = sessionApi.advanceTeaching(state, plan);
      assert.notEqual(next, state, `${lesson.id} introduction did not advance.`);
      state = next;
      assert.ok(++advances <= (plan?.steps.length ?? 1) + 1, `${lesson.id} introduction did not finish.`);
    }
    assert.equal(state.phase, 'practice', `${lesson.id} did not enter practice.`);

    const payload = await payloadApi.loadLessonPayload(lesson.id);
    assert.ok(payload, `${lesson.id} has no lesson payload.`);
    const lessonItemById = new Map(payload.items.map(item => [item.id, item]));
    for (const task of lesson.tasks) {
      const taskEligibility = eligibility.eligibilityForTask(task, state, access, lesson.introducedObjectiveIds);
      if (!taskEligibility.eligible) {
        assert.ok(plannedAudioHold(task, taskEligibility), `${lesson.id}/${task.id} is blocked: ${taskEligibility.reasons.join(' | ')}`);
        state = sessionApi.nextTask({ ...state, feedback: 'omitted' });
        skippedPlannedAudioCount++;
        continue;
      }
      const fullTask = payload.tasks.find(candidate => candidate.id === task.id);
      assert.ok(fullTask, `${lesson.id}/${task.id} is absent from its deferred payload.`);
      const item = lessonItemById.get(fullTask.itemId);
      assert.ok(item, `${lesson.id}/${task.id} has no canonical item in its payload.`);
      if (fullTask.kind === 'open-response') {
        assert.ok(fullTask.modelAnswer?.trim(), `${lesson.id}/${task.id} has no model answer for the synthetic submission.`);
        assert.ok(fullTask.rubricRef?.trim(), `${lesson.id}/${task.id} has no rubric reference.`);
        assert.equal(fullTask.selfCheckCriteria?.length, 3, `${lesson.id}/${task.id} needs three guided self-check criteria.`);
        const before = state.attempts.length;
        state = sessionApi.recordAnswer({ ...state, answer: fullTask.modelAnswer }, false, item, fullTask);
        assert.equal(state.attempts.length, before + 1, `${lesson.id}/${task.id} did not record the open submission.`);
        assert.equal(state.attempts.at(-1).outcome, 'submitted-for-review', `${lesson.id}/${task.id} incorrectly graded an open response automatically.`);
        state = sessionApi.nextTask(state);
        taskCount++;
        openResponseCount++;
        continue;
      }
      const answer = sessionApi.expectedAnswer(item, fullTask.kind, fullTask);
      assert.ok(typeof answer === 'string' && answer.length > 0, `${lesson.id}/${task.id} has no declared answer for the synthetic fixture.`);
      const before = state.attempts.length;
      state = sessionApi.recordAnswer({ ...state, answer }, false, item, fullTask);
      assert.equal(state.attempts.length, before + 1, `${lesson.id}/${task.id} did not record an answer.`);
      assert.equal(state.attempts.at(-1).outcome, 'correct', `${lesson.id}/${task.id} synthetic answer was not correct.`);
      state = sessionApi.nextTask(state);
      taskCount++;
    }
    assert.equal(state.phase, 'complete', `${lesson.id} did not complete after its tasks.`);
    assert.ok(state.completed.includes(lesson.id), `${lesson.id} was not recorded as completed.`);
  }
  if (previousRoute.length && requestedRoute.length) assert.ok(priorSnapshot, `No se construyó el snapshot sintético previo a ${requestedLevel}.`);

  const snapshotSummary = priorSnapshot
    ? ` Snapshot sintético antes de ${requestedLevel}: niveles ${priorSnapshot.levels.join(', ')} completados, ${priorSnapshot.lessons} lecciones, Session v1 validada.`
    : '';
  process.stdout.write(`Fixture sintético; F–${requestedLevel ?? 'N1'} preview: ${route.length} lecciones, ${taskCount - openResponseCount} respuestas cerradas correctas, ${openResponseCount} respuestas abiertas enviadas sin calificación automática, ${skippedPlannedAudioCount} tareas omitidas porque cada clip sigue planned con motivo individual, 0 bloqueos sin motivo.${snapshotSummary} No representa uso ni revisión humana.\n`);
} finally {
  await server.close();
}
