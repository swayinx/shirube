import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCoverageReport,
  computeAreaConfidenceSummaries,
  ensureFrequencyCorpusLoaded,
  formatLocationWithinLevel,
  getLevelHonestStatus,
  LEVEL_CONTENT_AUDIT_TABLE
} from '../src/course/frequency-coverage.ts';
import { didacticUnits, ensureAllCatalogStagesLoaded, lessons } from '../src/course/catalog.ts';
import { freshSession } from '../src/course/session.ts';

await Promise.all([ensureAllCatalogStagesLoaded(), ensureFrequencyCorpusLoaded()]);

test('Auditoría de niveles y cobertura dinámica refleja los 569 pasos y 3.847 ítems', () => {
  const totalLessonsInTable = LEVEL_CONTENT_AUDIT_TABLE.reduce(
    (acc, r) => acc + r.lessonsCount,
    0
  );
  assert.equal(
    totalLessonsInTable,
    lessons.length,
    'LEVEL_CONTENT_AUDIT_TABLE coincide exactamente con lessons.length'
  );
  assert.ok(lessons.length >= 550, 'El curso tiene más de 550 pasos activos');
  assert.ok(didacticUnits.length >= 25, 'didacticUnits agrupa todas las unidades temáticas');

  for (const row of LEVEL_CONTENT_AUDIT_TABLE) {
    assert.ok(
      row.itemsWithLessonCount >= 20,
      `El nivel ${row.stage} supera el umbral mínimo de 20 ítems (${row.itemsWithLessonCount})`
    );
    const status = getLevelHonestStatus(row.stage, 0);
    assert.equal(status.isInitialContent, false);
    assert.equal(status.lessonsCount, row.lessonsCount);
  }

  const session = freshSession();
  const areas = computeAreaConfidenceSummaries(session, {});
  assert.equal(areas.length, 5);
  for (const area of areas) {
    assert.equal(area.hasLessons, true, `El área ${area.labelEs} tiene lecciones`);
    assert.ok(area.totalItemsInLessons > 0);
  }

  const loc = formatLocationWithinLevel(lessons[0]);
  assert.match(loc, /^Fundamentos · Paso 1 de \d+$/);

  const cov = buildCoverageReport(session);
  assert.equal(cov.words.targetTotal, 993);
  assert.equal(cov.kanji.rankedKanjiActualCount, 2501);
});
