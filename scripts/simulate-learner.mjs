import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false },
});

try {
  const [catalog, eligibility, sessionApi, payloadApi, teachingIndex] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog-runtime.ts'),
    server.ssrLoadModule('/src/course/eligibility.ts'),
    server.ssrLoadModule('/src/course/session.ts'),
    server.ssrLoadModule('/src/course/lesson-payload-contract.ts'),
    server.ssrLoadModule('/src/course/teaching-index.ts'),
  ]);
  const lessonById = new Map(catalog.lessons.map(lesson => [lesson.id, lesson]));
  const route = catalog.learningPathLessonIds
    .map(id => lessonById.get(id))
    .filter(lesson => lesson && !lesson.review && /^(?:F|N5)\./u.test(lesson.reference));
  assert.ok(route.length > 0, 'F+N5 preview route is empty.');
  assert.equal(route.some(lesson => /^N4\./u.test(lesson.reference)), false, 'F+N5 route contains N4 content.');

  const access = { access: 'preview' };
  let state = sessionApi.freshSession();
  let taskCount = 0;
  const remaining = new Set(route.map(lesson => lesson.id));
  while (remaining.size) {
    const lesson = route.find(candidate => remaining.has(candidate.id) && eligibility.eligibilityForLesson(candidate.id, state, access).eligible);
    if (!lesson) {
      const blocked = route.find(candidate => remaining.has(candidate.id));
      const lessonEligibility = eligibility.eligibilityForLesson(blocked.id, state, access);
      const blockedTasks = blocked.tasks.map(task => [task.id, eligibility.eligibilityForTask(task, state, access, blocked.introducedObjectiveIds)])
        .filter(([, result]) => !result.eligible)
        .map(([taskId, result]) => `${taskId}: ${result.reasons.join(', ')}`);
      assert.fail(`Fixture sintético: tras ${route.length - remaining.size} lecciones y ${taskCount} respuestas correctas no queda una lección F+N5 elegible; ${blocked.id}: ${[...lessonEligibility.reasons, ...blockedTasks].join(' | ')}`);
    }
    remaining.delete(lesson.id);
    const lessonEligibility = eligibility.eligibilityForLesson(lesson.id, state, access);
    assert.ok(lessonEligibility.eligible, `${lesson.id} became blocked before opening.`);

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
      assert.ok(taskEligibility.eligible, `${lesson.id}/${task.id} is blocked: ${taskEligibility.reasons.join(' | ')}`);
      const fullTask = payload.tasks.find(candidate => candidate.id === task.id);
      assert.ok(fullTask, `${lesson.id}/${task.id} is absent from its deferred payload.`);
      const item = lessonItemById.get(fullTask.itemId);
      assert.ok(item, `${lesson.id}/${task.id} has no canonical item in its payload.`);
      assert.notEqual(fullTask.kind, 'open-response', `${lesson.id}/${task.id} requires human grading and cannot be simulated as correct.`);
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

  process.stdout.write(`Fixture sintético; F+N5 preview: ${route.length} lecciones, ${taskCount} tareas correctas, 0 bloqueos. No representa uso ni revisión humana.\n`);
} finally {
  await server.close();
}
