import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createTemporarySsrServer } from './lib/teaching-source-server.mjs';

const freshness = spawnSync(process.execPath, ['scripts/generate-teaching-runtime.mjs', '--check'], { encoding: 'utf8' });
if (freshness.status !== 0) throw new Error(freshness.stderr || freshness.stdout || 'Índice de enseñanza obsoleto.');

const ssr = await createTemporarySsrServer(process.cwd(), 'check-teaching-index');
const { server } = ssr;
try {
  const [index, teaching, catalog] = await Promise.all([
    server.ssrLoadModule('/src/course/teaching-index.ts'),
    server.ssrLoadModule('/src/course/teaching.ts'),
    server.ssrLoadModule('/src/course/catalog.ts'),
  ]);
  for (const lesson of catalog.lessons) {
    assert.deepEqual(
      index.teachingPublicationIssuesFromIndex(lesson.id),
      teaching.teachingPublicationIssues(lesson.id),
      `Gate de índice distinto para ${lesson.id}`,
    );
    const full = teaching.teachingForLesson(lesson.id);
    const compact = index.teachingIndexForLesson(lesson.id);
    if (lesson.payloadLoading === 'deferred' && !lesson.review) {
      // A session helper may also keep a validated full plan for cursor decoding;
      // the UI consumes the payload, while this index is responsible only for its synchronous gate.
      assert.ok(compact, `El índice ligero conserva gates para ${lesson.id}`);
      assert.ok(compact.publicationIssues.some(issue => /revisión aprobada/u.test(issue)), `La proyección diferida conserva el bloqueo draft para ${lesson.id}`);
      if (full) {
        assert.deepEqual(compact.steps, full.steps.map(({ id, introducedObjectiveIds, legacyStepIds }) => ({ id, introducedObjectiveIds, ...(legacyStepIds ? { legacyStepIds } : {}) })));
        assert.deepEqual(compact.review, full.review);
      }
      continue;
    }
    assert.equal(Boolean(compact), Boolean(full), `Presencia de plan distinta para ${lesson.id}`);
    if (full && compact) {
      assert.deepEqual(compact.steps, full.steps.map(({ id, introducedObjectiveIds, legacyStepIds }) => ({ id, introducedObjectiveIds, ...(legacyStepIds ? { legacyStepIds } : {}) })));
      assert.deepEqual(compact.review, full.review);
      assert.equal(compact.publicationReady, teaching.teachingPublicationIssues(lesson.id).length === 0);
    }
  }
  assert.deepEqual(index.teachingPublicationIssuesFromIndex('unknown.lesson'), ['La actividad no existe en el catálogo.']);
  const missingPlan = catalog.lessons.find(lesson => !lesson.review && lesson.payloadLoading !== 'deferred' && !teaching.teachingForLesson(lesson.id));
  assert.equal(missingPlan, undefined, 'Todos los lessons curriculares tienen plan; la API gate de faltante se conserva en el derivado.');
  process.stdout.write(`${freshness.stdout.trim()}\nGate síncrono coincide con enseñanza completa: ${catalog.lessons.length} lecciones, ${catalog.reviewLessonIds.length} repasos.\n`);
} finally {
  await ssr.close();
}
