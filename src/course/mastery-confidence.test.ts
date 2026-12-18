import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSession, recordAnswer } from './session';
import {
  buildCleanSyllabusSummary,
  buildFormulaForItem,
  computeGlobalCorpusSummary,
  computeGlobalMasterySnapshot,
  computeGroupConfidence,
  computeItemConfidence,
  computeStageCorpusMetrics,
  ENHANCED_KANJI_CATALOG,
  FULL_CURRICULUM_BLUEPRINT,
  getClearMemoryStatus,
  KANA_MATRIX_ROWS
} from './mastery-confidence';

test('computeItemConfidence and getClearMemoryStatus track 0/3 to 3/3 written recall hits', () => {
  let session = createInitialSession();
  const initialAo = computeItemConfidence(session, 'ao');
  assert.equal(initialAo.percentage, 0);
  assert.equal(initialAo.tier, 'unseen');
  assert.equal(getClearMemoryStatus(initialAo).hits, 0);

  // Simulate two independent correct answers on item 'a' in lesson-f01-vocales
  const r1 = recordAnswer(session, 'a', {
    assisted: false,
    correction: false,
    advanceOnAttempt: false
  });
  session = r1.session;

  const afterOneHit = computeItemConfidence(session, 'a');
  assert.ok(afterOneHit.percentage >= 60, `Expected >= 60%, got ${afterOneHit.percentage}%`);
  assert.equal(afterOneHit.independentHits, 1);
  assert.equal(getClearMemoryStatus(afterOneHit).hits, 1);

  const r2 = recordAnswer(session, 'a', {
    assisted: false,
    correction: false,
    advanceOnAttempt: false
  });
  session = r2.session;

  const afterTwoHits = computeItemConfidence(session, 'a');
  assert.ok(afterTwoHits.percentage >= 80, `Expected >= 80%, got ${afterTwoHits.percentage}%`);
  assert.equal(afterTwoHits.tier, 'learning');
  assert.equal(getClearMemoryStatus(afterTwoHits).hits, 2);
  assert.equal(getClearMemoryStatus(afterTwoHits).stageCode, 'step2');

  // Even 3 independent hits without stability >= 7 days or distinctDays >= 2 must NOT claim 'mastered'
  const massedThree = getClearMemoryStatus({
    ...afterTwoHits,
    independentHits: 3,
    distinctDays: 1,
    stabilityDays: 2
  });
  assert.equal(massedThree.stageCode, 'step2');
  const sameDayHighStability = getClearMemoryStatus({
    ...afterTwoHits,
    independentHits: 3,
    distinctDays: 1,
    stabilityDays: 7
  });
  assert.equal(sameDayHighStability.stageCode, 'step2');
  const spacedThree = getClearMemoryStatus({
    ...afterTwoHits,
    independentHits: 3,
    distinctDays: 2,
    stabilityDays: 7
  });
  assert.equal(spacedThree.stageCode, 'mastered');
});

test('KANA_MATRIX_ROWS and ENHANCED_KANJI_CATALOG cover Hiragana, Katakana, and Kanji with linked course items', () => {
  assert.ok(KANA_MATRIX_ROWS.length >= 12);
  const allCells = KANA_MATRIX_ROWS.flatMap((row) => row.cells.filter(Boolean));
  assert.ok(allCells.length >= 50);

  for (const cell of allCells) {
    assert.ok(cell?.hiragana, 'Cell must have hiragana');
    assert.ok(cell?.katakana, 'Cell must have katakana');
    assert.ok((cell?.linkedItemIds.length ?? 0) > 0, `Cell ${cell?.id} must link to course items`);
  }

  assert.equal(ENHANCED_KANJI_CATALOG.length, 16);
  const aoKanji = ENHANCED_KANJI_CATALOG.find((k) => k.char === '青');
  assert.ok(aoKanji);
  assert.ok(aoKanji.linkedItemIds.includes('ao'));
  assert.ok(aoKanji.linkedItemIds.includes('aoi'));
});

test('computeStageCorpusMetrics, computeGlobalCorpusSummary, FULL_CURRICULUM_BLUEPRINT, and buildFormulaForItem', () => {
  const session = createInitialSession();
  const syllabus = buildCleanSyllabusSummary(session);
  assert.equal(syllabus.length, 6);

  const allBlueprints = Object.values(FULL_CURRICULUM_BLUEPRINT);
  assert.equal(allBlueprints.length, 6);
  const totalChapters = allBlueprints.reduce((acc, b) => acc + b.editorialChaptersCount, 0);
  const totalSubtopics = allBlueprints.reduce((acc, b) => acc + b.editorialSubtopicsCount, 0);
  assert.equal(totalChapters, 258);
  assert.equal(totalSubtopics, 1604);

  const fundMetrics = computeStageCorpusMetrics(session, 'Fundamentos');
  assert.ok(fundMetrics.core1000InCourse > 0);
  assert.ok(fundMetrics.kanjiInCourse > 0);

  const globalCorpus = computeGlobalCorpusSummary(session);
  assert.ok(globalCorpus.totalCore1000Words >= 45);
  assert.equal(globalCorpus.totalKanji, 16);

  const aoFormula = buildFormulaForItem('ao');
  assert.ok(aoFormula);
  assert.equal(aoFormula.result.jp, 'あお');
  assert.ok(!aoFormula.result.meaning.includes('«') && !aoFormula.result.meaning.includes('»'));
  assert.ok(aoFormula.contrastPair);
  assert.equal(aoFormula.contrastPair.leftFormula.jp, 'あお');
  assert.equal(aoFormula.contrastPair.rightFormula.jp, 'あおい');

  const snapshot = computeGlobalMasterySnapshot(session);
  assert.equal(typeof snapshot.hiraganaKatakanaConfidence.percentage, 'number');
  const groupMetric = computeGroupConfidence(session, ['ao', 'aoi']);
  assert.equal(groupMetric.percentage, 0);
});
