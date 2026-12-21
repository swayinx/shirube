import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {
  DEFAULT_POST_REPEAT_PAUSE_MS,
  getListeningPauseMs,
  shouldUseBlankListeningCanvas
} from './exam-schema';
import type { JlptExamScoreReport } from './exam-scoring';
import {
  MOCK_DB_NAME,
  getOptInReviewQueueFromMock,
  listMockAttempts,
  resetMockStoreDbForTests,
  saveMockAttempt,
  updateMockErrorTag,
  updateMockOptInReviewIds,
  type StoredMockAttempt
} from './mock-store';

async function resetMockIdb(): Promise<void> {
  resetMockStoreDbForTests();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(MOCK_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

function makeReport(examId: string): JlptExamScoreReport {
  return {
    examId,
    level: 'N5',
    runMode: 'strict_exam',
    evaluationMode: 'diagnostic_sample',
    isSample: true,
    officialItemCount: 67,
    officialStructure: {
      level: 'N5',
      structureType: 'two_block_unified',
      totalMaxScore: 180,
      totalPassMin: 80,
      officialItemCount: 67,
      officialTotalMinutes: 90,
      blocks: []
    },
    scoringBlocks: [],
    sectionScores: [],
    timeManagement: [],
    totalElapsedSeconds: 120,
    totalTargetSeconds: 600,
    totalScaledScore: null,
    totalMaxScore: 180,
    totalPassMin: 80,
    passSectionMin: 19,
    failedSections: [],
    failedBlocks: [],
    passedTotal: null,
    passed: null,
    failureReason: 'not_applicable',
    totalCorrect: 1,
    totalQuestions: 4,
    totalUnanswered: 0,
    overallAccuracy: 0.25,
    mondaiBreakdown: [],
    questionReviews: [
      {
        questionId: 'q-ok',
        section: 'vocabulary',
        scoringBlock: 'language_reading',
        mondai: 'kanji-reading',
        selectedIndex: 0,
        correctIndex: 0,
        isCorrect: true,
        isUnanswered: false,
        selectedWhyWrongEs: null,
        explanationEs: 'Correcta.',
        distractorNotes: []
      },
      {
        questionId: 'q-a-selected',
        section: 'listening',
        scoringBlock: 'listening',
        mondai: 'listening-gist',
        selectedIndex: 1,
        correctIndex: 0,
        isCorrect: false,
        isUnanswered: false,
        selectedWhyWrongEs: 'Confusión.',
        explanationEs: 'Explicación A.',
        distractorNotes: []
      },
      {
        questionId: 'q-a-unselected',
        section: 'grammar_reading',
        scoringBlock: 'language_reading',
        mondai: 'grammar-choice',
        selectedIndex: 2,
        correctIndex: 0,
        isCorrect: false,
        isUnanswered: false,
        selectedWhyWrongEs: 'No aplica.',
        explanationEs: 'Explicación A2.',
        distractorNotes: []
      },
      {
        questionId: 'q-b',
        section: 'listening',
        scoringBlock: 'listening',
        mondai: 'listening-immediate',
        selectedIndex: 3,
        correctIndex: 0,
        isCorrect: false,
        isUnanswered: false,
        selectedWhyWrongEs: 'Prisa.',
        explanationEs: 'Explicación B.',
        distractorNotes: []
      }
    ],
    disclaimerEs: 'Diagnóstico de muestra.'
  };
}

function makeAttempt(attemptId: string, completedAt: string): StoredMockAttempt {
  return {
    attemptId,
    examId: 'n5-sample',
    level: 'N5',
    runMode: 'strict_exam',
    evaluationMode: 'diagnostic_sample',
    startedAt: '2026-12-20T10:00:00.000Z',
    completedAt,
    scoreTotal: null,
    passed: null,
    report: makeReport('n5-sample'),
    errorTags: {},
    optInReviewIds: []
  };
}

test('shouldUseBlankListeningCanvas y getListeningPauseMs cumplen el contrato JLPT', () => {
  assert.equal(shouldUseBlankListeningCanvas('listening-gist', 'strict_exam'), true);
  assert.equal(shouldUseBlankListeningCanvas('listening-immediate', 'strict_exam'), true);

  assert.equal(shouldUseBlankListeningCanvas('listening-gist', 'guided_practice'), false);
  assert.equal(shouldUseBlankListeningCanvas('listening-immediate', 'guided_practice'), false);
  assert.equal(shouldUseBlankListeningCanvas('listening-task', 'strict_exam'), false);
  assert.equal(shouldUseBlankListeningCanvas('listening-point', 'strict_exam'), false);
  assert.equal(shouldUseBlankListeningCanvas('reading-short', 'strict_exam'), false);

  assert.equal(getListeningPauseMs({}), DEFAULT_POST_REPEAT_PAUSE_MS);
  assert.equal(getListeningPauseMs({ postRepeatPauseMs: 0 }), DEFAULT_POST_REPEAT_PAUSE_MS);
  assert.equal(getListeningPauseMs({ postRepeatPauseMs: -500 }), DEFAULT_POST_REPEAT_PAUSE_MS);
  assert.equal(getListeningPauseMs({ postRepeatPauseMs: 9500 }), 9500);
});

test('mock-store persiste, ordena, etiqueta A/B/C y filtra cola opt-in sin tocar FSRS', async () => {
  await resetMockIdb();

  const older = makeAttempt('attempt-1', '2026-12-20T10:30:00.000Z');
  const newer = makeAttempt('attempt-2', '2026-12-21T12:00:00.000Z');

  await saveMockAttempt(older, { syncRemote: false });
  await saveMockAttempt(newer, { syncRemote: false });

  const list = await listMockAttempts({ syncRemote: false });
  assert.deepEqual(
    list.map((a) => a.attemptId),
    ['attempt-2', 'attempt-1']
  );

  await updateMockErrorTag('attempt-2', 'q-a-selected', 'A', { syncRemote: false });
  await updateMockErrorTag('attempt-2', 'q-a-unselected', 'A', { syncRemote: false });
  await updateMockErrorTag('attempt-2', 'q-b', 'B', { syncRemote: false });
  await updateMockErrorTag('attempt-2', 'q-ok', 'C', { syncRemote: false });
  const afterRemove = await updateMockErrorTag('attempt-2', 'q-ok', null, { syncRemote: false });
  assert.ok(afterRemove);
  assert.equal(afterRemove.errorTags['q-ok'], undefined);

  const afterOptIn = await updateMockOptInReviewIds('attempt-2', ['q-a-selected', 'q-b']);
  assert.ok(afterOptIn);
  assert.deepEqual(afterOptIn.optInReviewIds, ['q-a-selected']);

  const optInQueue = getOptInReviewQueueFromMock(afterOptIn);
  assert.deepEqual(
    optInQueue.map((q) => q.questionId),
    ['q-a-selected']
  );

  // Cambiar de A a B debe retirar el ítem de optInReviewIds automáticamente
  const reclassified = await updateMockErrorTag('attempt-2', 'q-a-selected', 'B', {
    syncRemote: false
  });
  assert.ok(reclassified);
  assert.deepEqual(reclassified.optInReviewIds, []);
  assert.deepEqual(getOptInReviewQueueFromMock(reclassified), []);
});

test('guardar y etiquetar simulacros nunca crea shirube_event_log_db_v1', async () => {
  await resetMockIdb();

  // Eliminar si hubiera quedado de otra prueba
  await new Promise<void>((resolve) => {
    const del = indexedDB.deleteDatabase('shirube_event_log_db_v1');
    del.onsuccess = () => resolve();
    del.onerror = () => resolve();
    del.onblocked = () => resolve();
  });

  const attempt = makeAttempt('attempt-isolated', '2026-12-21T14:00:00.000Z');
  await saveMockAttempt(attempt, { syncRemote: false });
  await updateMockErrorTag('attempt-isolated', 'q-a-selected', 'A', { syncRemote: false });
  await updateMockOptInReviewIds('attempt-isolated', ['q-a-selected']);

  const dbs = typeof indexedDB.databases === 'function' ? await indexedDB.databases() : [];
  assert.equal(
    dbs.some((db) => db.name === 'shirube_event_log_db_v1'),
    false,
    'El store de simulacros no debe abrir ni crear shirube_event_log_db_v1'
  );
  assert.equal(
    dbs.some((db) => db.name === MOCK_DB_NAME),
    true,
    'Debe existir el store aislado shirube_jlpt_mocks_v1'
  );
});
