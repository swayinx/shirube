import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const templateLesson = catalog.lessons.find(lesson => !lesson.review && lesson.tasks.length);
  const templateUnit = catalog.didacticUnits.find(unit => unit.lessons.includes(templateLesson.id));
  assert(templateLesson && templateUnit, 'Performance fixture needs a curricular lesson and unit.');

  const firstSyntheticItemIndex = catalog.items.length;
  let nextItemId = firstSyntheticItemIndex;
  while (catalog.items.length < 10_000) {
    const id = `perf.item.${String(nextItemId).padStart(5, '0')}`;
    const item = { ...catalog.items[0], id, form: `項目${nextItemId}`, reading: `item${nextItemId}` };
    catalog.items.push(item);
    catalog.itemById.set(id, item);
    nextItemId++;
  }

  const syntheticLessonIds = [];
  let nextLesson = 0;
  while (catalog.lessons.length < 1_400) {
    const itemId = `perf.item.${String(firstSyntheticItemIndex + nextLesson).padStart(5, '0')}`;
    const item = catalog.itemById.get(itemId);
    const unitId = `perf.unit.${String(nextLesson).padStart(4, '0')}`;
    const lessonId = `perf.lesson.${String(nextLesson).padStart(4, '0')}`;
    const objectiveId = `perf.objective.${String(nextLesson).padStart(4, '0')}`;
    const taskId = `perf.task.${String(nextLesson).padStart(4, '0')}`;
    const objective = {
      id: objectiveId, itemId, unitId, modality: 'reading', dimension: 'kana-decoding', status: 'draft',
      prerequisites: [], review: { status: 'draft', note: 'Rendimiento sintético.' },
    };
    const task = {
      id: taskId, itemId, objectiveId, kind: 'reading', mode: 'independent',
      responseSpec: { language: 'ja', system: 'romaji', input: 'keyboard' },
    };
    const lesson = {
      id: lessonId, reference: 'F.PERF', title: `Lección sintética ${nextLesson}`, description: '', note: '',
      introducedObjectiveIds: [objectiveId], coverTone: 'mixed', items: [item], tasks: [task],
    };
    const unit = {
      ...structuredClone(templateUnit), id: unitId, title: `Unidad sintética ${nextLesson}`,
      editorialIds: [], parts: [], lessons: [lessonId], objectiveIds: [objectiveId], supportObjectiveIds: [],
    };
    catalog.objectives.push(objective);
    catalog.objectiveById.set(objectiveId, objective);
    catalog.lessons.push(lesson);
    catalog.lessonById.set(lessonId, lesson);
    catalog.lessonIndexById.set(lessonId, catalog.lessons.length - 1);
    catalog.taskByLessonAndId.set(lessonId, new Map([[taskId, task]]));
    catalog.didacticUnits.push(unit);
    catalog.unitById.set(unitId, unit);
    syntheticLessonIds.push(lessonId);
    nextLesson++;
  }
  assert.equal(catalog.items.length, 10_000);
  assert.equal(catalog.lessons.length, 1_400);
  const expectedCurricularLessonCount = catalog.lessons.filter(lesson => !lesson.review).length;

  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const route = await server.ssrLoadModule('/src/course/route.ts');
  const overview = await server.ssrLoadModule('/src/course/overview.ts');
  const reviews = await server.ssrLoadModule('/src/course/reviews.ts');
  const task = templateLesson.tasks[0];
  const attempts = Array.from({ length: 20_000 }, (_, index) => ({
    id: `perf-attempt-${String(index).padStart(5, '0')}`,
    at: '2026-10-20T12:00:00.000Z', lessonId: templateLesson.id, taskId: task.id, itemId: task.itemId,
    objectiveId: task.objectiveId, kind: task.kind, mode: task.mode, answer: 'respuesta sintética',
    outcome: 'wrong', assisted: false, correction: false, round: 0,
  }));
  const session = {
    ...sessionApi.freshSession(), completed: [...catalog.learningPathLessonIds, ...syntheticLessonIds], attempts,
  };
  assert.equal(sessionApi.decodeSession(session), session, 'Session v1 decodes after all six shards and their maps are ready.');

  const measure = fn => { const start = performance.now(); const result = fn(); return { result, ms: performance.now() - start }; };
  route.courseRoute(session, { access: 'preview' });
  overview.courseOverview(session, { access: 'preview' });
  reviews.reviewOverview(session, { now: '2026-10-21T00:00:00.000Z', access: 'preview' });
  const samples = [];
  for (let index = 0; index < 5; index++) {
    const iterSession = { ...session, attempts: [...session.attempts] };
    const courseRoute = measure(() => route.courseRoute(iterSession, { access: 'preview' }));
    const courseHome = measure(() => overview.courseOverview(iterSession, { access: 'preview' }));
    const reviewOverview = measure(() => reviews.reviewOverview(iterSession, { now: '2026-10-21T00:00:00.000Z', access: 'preview' }));
    assert.equal(courseRoute.result.units.length, catalog.didacticUnits.length);
    assert.equal(courseHome.result.counts.courseLessons, expectedCurricularLessonCount);
    assert.ok(reviewOverview.result.dailyQueue.flatMap(group => group.tasks).length <= 25);
    samples.push({ route: courseRoute.ms, home: courseHome.ms, reviews: reviewOverview.ms, total: courseRoute.ms + courseHome.ms + reviewOverview.ms });
  }
  const medianSample = [...samples].sort((a, b) => a.total - b.total)[Math.floor(samples.length / 2)];
  const summary = `synthetic ${catalog.items.length} items / ${catalog.lessons.length} lessons + ${attempts.length} attempts; median route ${medianSample.route.toFixed(1)} ms, home ${medianSample.home.toFixed(1)} ms, review ${medianSample.reviews.toFixed(1)} ms, combined ${medianSample.total.toFixed(1)} ms.`;
  if (medianSample.total > 150) {
    const roundedSamples = samples.map(sample => Object.fromEntries(Object.entries(sample).map(([key, value]) => [key, Number(value.toFixed(1))])));
    console.error(`Performance samples: ${JSON.stringify(roundedSamples)}`);
  }
  assert.ok(medianSample.total <= 150, `${summary} The 150 ms route + home + review budget was exceeded.`);
  console.log(`OK: ${summary}`);
} finally {
  await server.close();
}
