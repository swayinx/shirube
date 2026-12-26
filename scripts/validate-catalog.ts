import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'silent',
  appType: 'custom',
  server: { middlewareMode: true },
});
try {
  const { validateCatalog } = await server.ssrLoadModule('/src/course/catalog.ts');
  const { validateLearningPath } = await server.ssrLoadModule('/src/course/eligibility.ts');
  const { freshSession } = await server.ssrLoadModule('/src/course/session.ts');
  const { courseRoute } = await server.ssrLoadModule('/src/course/route.ts');
  const report = validateCatalog();
  const learningPath = validateLearningPath();
  const route = courseRoute(freshSession(), { access: 'preview' });
  const unitRoute = route.units.map(({ unit, editorialStatus, access, progress, lessons }) => ({
    id: unit.id,
    editorialStatus,
    cover: unit.cover,
    access: { mode: access.mode, state: access.state, eligibleLessonIds: access.eligibleLessonIds, blockedLessonIds: access.blockedLessons.map(lesson => lesson.lessonId) },
    progress,
    parts: unit.parts.map(({ id, editorialId, sourceHref, scope, status, lessonIds }) => ({ id, editorialId, sourceHref, scope, status, lessonIds })),
    lessonIds: lessons.map(lesson => lesson.id),
  }));
  const result = {
    valid: report.valid && learningPath.valid,
    counts: report.counts,
    duplicateIds: report.duplicateIds,
    taskIdCollisions: report.taskIdCollisions,
    missingReferences: report.missingReferences,
    prerequisites: { total: report.prerequisites.length, passed: report.prerequisites.filter(edge => edge.passed).length, cycles: report.prerequisiteCycles },
    checks: report.checks,
    learningPath,
    unitRoute,
    reviews: route.reviews.map(review => review.id),
  };
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.valid) process.exitCode = 1;
} finally {
  await server.close();
}
