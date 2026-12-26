import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAreaConfidenceSummaries,
  ensureFrequencyCorpusLoaded,
  formatLocationWithinLevel,
  getLevelHonestStatus,
  sampleOfficialSpanishGlossWords
} from '../course/frequency-coverage';
import { AUDIO_MANIFEST, ensureAllAudioStagesLoaded } from '../audio';
import { ensureAllCatalogStagesLoaded, items, lessons } from '../course/catalog';
import { advanceTeaching, beginLessonPractice, freshSession } from '../course/session';
import { practiceRound } from '../course/practice-round';
import {
  GRAMMAR_BLOCK_INTRO,
  GRAMMAR_SCHEMAS,
  getGrammarTeachingSchema,
  resolveExampleAudioAssetIds
} from '../course/grammar-schemas';
import {
  applyExerciseInputConversion,
  buildExerciseForItem,
  chooseExerciseType,
  classifyPieceType,
  cleanDisplayEs,
  cleanItemMeaningEs,
  detectInputModeMismatchHint,
  doesCueContainAnswer,
  evaluateExerciseResponse,
  filterDistinctSpanishSynonyms,
  type ExerciseType
} from './exercise-engine';
import {
  appendStudyEvent,
  applyStudyEventToState,
  buildAdaptiveBatchDeck,
  createEmptyReplayedState,
  CURRENT_POLICY_VERSION,
  deriveDeterministicRating,
  deriveVersionedAttemptRating,
  detectConfusedItem,
  detectWeakPoints,
  FSRS_RECOVERY_MODE_STORAGE_KEY,
  getFsrsRecoveryMode,
  importStudyLogFromJson,
  latencyBucketKey,
  loadAllStudyEvents,
  replayStudyEventsToState,
  requeueCardAfterAgain,
  resolveCardBadgeLabel,
  sanitizeAttemptLatencies,
  serializeStudyLogToJson,
  setFsrsRecoveryMode,
  STUDY_LOG_SCHEMA_VERSION,
  type StudyLogEvent
} from './study-event-log';

test('PARTE 1.1 & 4.1: anti-copy invariant — for every catalog item (5,627 items across Lotes 1–10) and every generated exercise in practice and review, the cue never equals or contains the accepted answer', async () => {
  await Promise.all([
    ensureAllCatalogStagesLoaded(),
    ensureAllAudioStagesLoaded(),
    ensureFrequencyCorpusLoaded()
  ]);
  assert.equal(items.length, 6222, 'El catálogo activo debe tener exactamente 6222 ítems tras Lotes 1–10 (incluyendo N2–N1)');

  for (const item of items) {
    let prevExType: ExerciseType | null = null;
    // Probamos intentos consecutivos 1..4 (tanto practice como review usan buildExerciseForItem)
    for (let attemptNum = 1; attemptNum <= 4; attemptNum++) {
      const ex = buildExerciseForItem(item, attemptNum, {
        lastExerciseType: prevExType,
        audioAvailable: true
      });
      prevExType = ex.exerciseType;

      const check = doesCueContainAnswer(
        [ex.cuePrimaryText, ex.cueSecondaryText],
        ex.acceptedAnswers
      );

      assert.equal(
        check.violates,
        false,
        `Invariante 1.1 violado en ítem "${item.id}" (${ex.pieceType}, ${ex.exerciseType}): la pista "${check.offendingCue}" contiene la respuesta "${check.offendingAnswer}"`
      );
    }

    // También verificamos todos los tipos de ejercicio aplicables por tipo de pieza
    const pieceType = classifyPieceType(item);
    const applicableTypes: ExerciseType[] =
      pieceType === 'kana'
        ? ['P4', 'P2']
        : pieceType === 'kanji'
          ? ['P3', 'P6', 'P1']
          : pieceType === 'frase'
            ? ['P6', 'P5', 'P1']
            : ['P6', 'P1', 'P2', 'P5'];

    for (const forcedType of applicableTypes) {
      const ex = buildExerciseForItem(item, 1, {
        forceExerciseType: forcedType,
        audioAvailable: true
      });
      const check = doesCueContainAnswer(
        [ex.cuePrimaryText, ex.cueSecondaryText],
        ex.acceptedAnswers
      );
      assert.equal(
        check.violates,
        false,
        `Invariante 1.1 violado en ítem "${item.id}" con ejercicio forzado ${forcedType}: pista "${check.offendingCue}" vs respuesta "${check.offendingAnswer}"`
      );
    }
  }
});

test('PARTE 1.3 (P4) & 4.2: romaji->kana conversion is disabled when expectedScript === "romaji" and active only when expectedScript === "kana"', () => {
  const itemA = items.find((it) => it.id === 'a')!;
  const exP4 = buildExerciseForItem(itemA, 1, { forceExerciseType: 'P4' });

  assert.equal(exP4.exerciseType, 'P4');
  assert.equal(exP4.expectedScript, 'romaji');
  assert.equal(exP4.conversionOn, false);

  // Al escribir "a" en P4 se muestra "a", nunca "あ"
  assert.equal(applyExerciseInputConversion('a', exP4), 'a');
  assert.equal(applyExerciseInputConversion('ka', exP4), 'ka');
  assert.equal(evaluateExerciseResponse('a', exP4).correct, true);

  // Cuando expectedScript === 'kana' (ej. P2 dictado de kana o P1 palabra), la conversión está activa
  const exP2 = buildExerciseForItem(itemA, 2, { forceExerciseType: 'P2' });
  assert.equal(exP2.expectedScript, 'kana');
  assert.equal(exP2.conversionOn, true);
  assert.equal(applyExerciseInputConversion('a', exP2), 'あ');
  assert.equal(evaluateExerciseResponse('a', exP2).correct, true);

  // En P6 (japonés → español) expectedScript === 'spanish' y la conversión romaji->kana está DESACTIVADA
  const itemIe = items.find((it) => it.id === 'ie')!;
  const exP6 = buildExerciseForItem(itemIe, 1, { forceExerciseType: 'P6' });
  assert.equal(exP6.exerciseType, 'P6');
  assert.equal(exP6.expectedScript, 'spanish');
  assert.equal(exP6.conversionOn, false);
  assert.equal(exP6.audioPolicy.allowAutoPlayOnShow, false);
  assert.equal(exP6.audioPolicy.playFeedbackAudioAfterSubmit, true);
  assert.equal(applyExerciseInputConversion('casa', exP6), 'casa');
  assert.equal(evaluateExerciseResponse('casa', exP6).correct, true);
  assert.equal(evaluateExerciseResponse('La casa!', exP6).correct, true);
});

test('PARTE 1.4 & 4.4: deterministic exercise selection never repeats consecutive exercise types and respects pieceType pools', () => {
  for (const item of items) {
    const pieceType = classifyPieceType(item);
    const first = chooseExerciseType(item, 1, { audioAvailable: true });
    const second = chooseExerciseType(item, 2, {
      lastExerciseType: first,
      audioAvailable: true
    });
    const third = chooseExerciseType(item, 3, {
      lastExerciseType: second,
      audioAvailable: true
    });

    // Determinista: repetir la llamada con los mismos argumentos produce el mismo resultado
    assert.equal(
      chooseExerciseType(item, 1, { audioAvailable: true }),
      first
    );
    assert.equal(
      chooseExerciseType(item, 2, { lastExerciseType: first, audioAvailable: true }),
      second
    );

    // Nunca repite tipo consecutivo
    assert.notEqual(
      first,
      second,
      `El ítem ${item.id} (${pieceType}) repitió ${first} en intentos consecutivos 1 y 2`
    );
    assert.notEqual(
      second,
      third,
      `El ítem ${item.id} (${pieceType}) repitió ${second} en intentos consecutivos 2 y 3`
    );

    if (pieceType === 'kanji') {
      assert.ok(['P3', 'P6', 'P1'].includes(first));
      assert.ok(['P3', 'P6', 'P1'].includes(second));
    } else if (pieceType === 'kana') {
      assert.ok(['P4', 'P2'].includes(first));
      assert.ok(['P4', 'P2'].includes(second));
    } else if (pieceType === 'frase') {
      assert.ok(['P6', 'P5', 'P1'].includes(first));
      assert.ok(['P6', 'P5', 'P1'].includes(second));
    } else {
      assert.ok(['P6', 'P1', 'P2', 'P3', 'P5'].includes(first));
      assert.ok(['P6', 'P1', 'P2', 'P3', 'P5'].includes(second));
    }
  }

  // En palabras con audio: secuencia ['P6','P1','P6','P2'] (50% P6, 25% P1, 25% dictado P2)
  const wordItem = items.find((it) => it.id === 'ai')!;
  const w1 = chooseExerciseType(wordItem, 1, { audioAvailable: true });
  const w2 = chooseExerciseType(wordItem, 2, { lastExerciseType: w1, audioAvailable: true });
  const w3 = chooseExerciseType(wordItem, 3, { lastExerciseType: w2, audioAvailable: true });
  const w4 = chooseExerciseType(wordItem, 4, { lastExerciseType: w3, audioAvailable: true });
  assert.deepEqual([w1, w2, w3, w4], ['P6', 'P1', 'P6', 'P2']);

  // Si no hay audio disponible en una palabra, alterna P6 → P1 (sin dictado P2)
  assert.equal(
    chooseExerciseType(wordItem, 1, { audioAvailable: false }),
    'P6'
  );
  assert.equal(
    chooseExerciseType(wordItem, 2, { lastExerciseType: 'P6', audioAvailable: false }),
    'P1'
  );
});

test('PARTE 2 & 4.3: replay ignores legacy-copy and exposure events in memory state and confidence, but preserves them in JSON export', async () => {
  const mixedEvents: StudyLogEvent[] = [
    // 1. Primera exposición teaching -> evento 'exposure' (sin calificación ni efecto en FSRS)
    {
      id: 'exp-ai-1',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ai',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'teaching',
      at: '2026-11-08T08:00:00.000Z',
      versionPolitica: CURRENT_POLICY_VERSION
    },
    // 2. Evento antiguo de copia (legacy-copy) -> NO cuenta para estado de memoria ni confianza
    {
      id: 'legacy-copy-ai-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ai',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'legacy-copy',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-08T08:01:00.000Z',
      rawGiven: 'ai',
      normalizedGiven: 'あい',
      expected: 'あい',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: 'shirube-review-policy-v3'
    },
    // 3. Evento antiguo sin campo exerciseType (importado de versión previa) -> se normaliza a legacy-copy y se ignora en memoria
    {
      id: 'legacy-implicit-ie-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      at: '2026-11-08T08:02:00.000Z',
      rawGiven: 'ie',
      normalizedGiven: 'いえ',
      expected: 'いえ',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: 'shirube-review-policy-v3'
    }
  ];

  const replayed = replayStudyEventsToState(mixedEvents);

  // 'exposure' registra que el ítem fue expuesto, pero no crea tarjeta FSRS ni intento en sesión
  assert.equal(replayed.exposedItemIds['ai'], true);
  assert.equal(replayed.fsrsCards['ai'], undefined);
  assert.equal(replayed.fsrsCards['ie'], undefined);
  assert.equal(replayed.session.attempts.length, 0);
  assert.equal(replayed.attemptCountsByItem['ai'], undefined);

  // La confianza por área sigue en 0 vistos
  const areas = computeAreaConfidenceSummaries(replayed.session, replayed.fsrsCards);
  const vocabArea = areas.find((a) => a.id === 'vocabulario')!;
  assert.equal(vocabArea.seenCount, 0);

  // Sin embargo, al exportar a JSON se conservan todos los eventos (exposure + legacy-copy)
  const exportedJson = serializeStudyLogToJson(mixedEvents, 'default');
  const parsed = JSON.parse(exportedJson) as { events: StudyLogEvent[] };
  assert.equal(parsed.events.length, 3);
  assert.equal(parsed.events[0]?.kind, 'exposure');
  assert.equal(
    parsed.events[1]?.kind === 'attempt' ? parsed.events[1].exerciseType : null,
    'legacy-copy'
  );
  assert.equal(
    parsed.events[2]?.kind === 'attempt' ? parsed.events[2].exerciseType : null,
    'legacy-copy'
  );
});

test('deriveVersionedAttemptRating applies Again, Hard, Good, and Easy with personal median without penalizing slow answers', () => {
  // 1. Fallo -> Again
  assert.equal(deriveDeterministicRating(false, false), 'Again');
  assert.equal(deriveDeterministicRating(false, true), 'Again');

  // 2. Acierto con "Ver respuesta" o en el segundo intento -> Hard
  assert.equal(deriveDeterministicRating(true, true), 'Again');
  assert.equal(deriveDeterministicRating(true, false, true), 'Again');

  // 3. Menos de 5 muestras previas -> Good incluso con latencia rápida
  assert.equal(
    deriveVersionedAttemptRating({
      correct: true,
      usedReveal: false,
      totalValidLatencyMs: 900,
      priorValidLatenciesForType: [2000, 2100, 1900, 2050]
    }),
    'Good'
  );

  // 4. Con >= 5 muestras válidas previas (mediana = 2000 ms), <= 0.6 * 2000 = 1200 ms sube a Easy
  const priorSamples = [1800, 1900, 2000, 2100, 2200, 2000];
  assert.equal(
    deriveVersionedAttemptRating({
      correct: true,
      usedReveal: false,
      totalValidLatencyMs: 1150,
      priorValidLatenciesForType: priorSamples
    }),
    'Easy'
  );

  // 5. Latencia normal o muy lenta NUNCA baja de Good (lo lento nunca baja la calificación)
  assert.equal(
    deriveVersionedAttemptRating({
      correct: true,
      usedReveal: false,
      totalValidLatencyMs: 18500,
      priorValidLatenciesForType: priorSamples
    }),
    'Good'
  );

  // 6. Latencia descartada (null por pestaña oculta o > 20 s) NUNCA baja de Good
  const discardedHidden = sanitizeAttemptLatencies(1000, 500, true);
  assert.equal(discardedHidden.totalValidLatencyMs, null);
  const discardedOver20s = sanitizeAttemptLatencies(21000, 500, false);
  assert.equal(discardedOver20s.totalValidLatencyMs, null);

  assert.equal(
    deriveVersionedAttemptRating({
      correct: true,
      usedReveal: false,
      totalValidLatencyMs: discardedOver20s.totalValidLatencyMs,
      priorValidLatenciesForType: priorSamples
    }),
    'Good'
  );
});

test('detectConfusedItem and detectWeakPoints identify >= 3 Again in last 6 attempts or >= 2 confusions with same item', () => {
  const confused = detectConfusedItem('ie', 'いいえ');
  assert.equal(confused, 'iie');
  assert.equal(detectConfusedItem('ie', 'いえ'), null);

  const events: StudyLogEvent[] = [
    {
      id: 'wp-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-07T09:00:00.000Z',
      rawGiven: 'iie',
      normalizedGiven: 'いいえ',
      expected: 'いえ',
      correct: false,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Again',
      confusedWithItemId: 'iie'
    },
    {
      id: 'wp-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P2',
      cueKind: 'audio',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-07T09:01:00.000Z',
      rawGiven: 'iie',
      normalizedGiven: 'いいえ',
      expected: 'いえ',
      correct: false,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Again',
      confusedWithItemId: 'iie'
    },
    ...([1, 2, 3] as const).map((idx) => ({
      id: `wp-ao-${idx}`,
      kind: 'attempt' as const,
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ao',
      pieceType: 'palabra' as const,
      lessonId: 'lesson-f01-palabras',
      phase: 'practice' as const,
      exerciseType: (idx % 2 === 1 ? 'P1' : 'P2') as ExerciseType,
      cueKind: (idx % 2 === 1 ? 'meaning' : 'audio') as 'meaning' | 'audio',
      expectedScript: 'kana' as const,
      conversionOn: true,
      at: `2026-11-07T09:0${idx + 1}:00.000Z`,
      rawGiven: 'x',
      normalizedGiven: 'x',
      expected: 'あお',
      correct: false,
      usedReveal: false,
      attemptNumber: idx,
      derivedRating: 'Again' as const,
      confusedWithItemId: null
    }))
  ];

  const weakPoints = detectWeakPoints(events);
  const ieWeak = weakPoints.find((w) => w.itemId === 'ie');
  const aoWeak = weakPoints.find((w) => w.itemId === 'ao');

  assert.ok(ieWeak, 'ie debe detectarse como punto débil por >= 2 confusiones con iie');
  assert.equal(ieWeak.reasonKind, 'confusion');
  assert.equal(ieWeak.confusedWithItemId, 'iie');
  assert.match(ieWeak.reasonLabelEs, /confundes いえ con いいえ, 2 veces/);

  assert.ok(aoWeak, 'ao debe detectarse como punto débil por >= 3 Again en los últimos 6 intentos');
  assert.equal(aoWeak.reasonKind, 'repeated_again');
  assert.equal(aoWeak.againCountInWindow, 3);

  // Regresión: si confundes あき (cuyo comparison es えき) dos veces con きく, las líneas de contraste no deben mostrar えき
  const akiConfusionEvents: StudyLogEvent[] = [1, 2].map((idx) => ({
    id: `wp-aki-kiku-${idx}`,
    kind: 'attempt',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    profileId: 'default',
    itemId: 'aki',
    pieceType: 'palabra',
    lessonId: 'lesson-f04-palabras',
    phase: 'practice',
    exerciseType: 'P1',
    cueKind: 'meaning',
    expectedScript: 'kana',
    conversionOn: true,
    at: `2026-11-13T18:0${idx}:00.000Z`,
    rawGiven: 'kiku',
    normalizedGiven: 'きく',
    expected: 'あき',
    correct: false,
    usedReveal: false,
    attemptNumber: idx,
    derivedRating: 'Again',
    confusedWithItemId: 'kiku'
  }));
  const akiWeak = detectWeakPoints(akiConfusionEvents).find((w) => w.itemId === 'aki');
  assert.ok(akiWeak);
  assert.equal(akiWeak.confusedWithItemId, 'kiku');
  assert.match(akiWeak.reasonLabelEs, /confundes あき con きく, 2 veces/);
  const joinedLines = akiWeak.contrastLinesEs.join(' ');
  assert.equal(joinedLines.includes('えき'), false);
  assert.ok(joinedLines.includes('きく'));
});

test('requeueCardAfterAgain inserts failed card 3-5 positions later and prevents infinite requeue', () => {
  const baseDeck = Array.from({ length: 8 }, (_, idx) => ({
    key: `card-${idx + 1}`,
    requeuedCount: 0,
    requiresPreStudyContrast: idx === 0
  }));

  const afterFirstAgain = requeueCardAfterAgain(baseDeck, 0);
  assert.equal(afterFirstAgain.length, 9);

  const retryIdx = afterFirstAgain.findIndex((c) => c.key === 'card-1-retry-1');
  assert.ok(retryIdx >= 4 && retryIdx <= 6, `retryIdx (${retryIdx}) debe estar entre 4 y 6`);
  assert.equal(afterFirstAgain[retryIdx]?.requeuedCount, 1);
  assert.equal(afterFirstAgain[retryIdx]?.requiresPreStudyContrast, false);

  const afterSecondAgain = requeueCardAfterAgain(afterFirstAgain, retryIdx);
  assert.equal(afterSecondAgain.length, 9);
});

test('replaying the append-only event log reconstructs FSRS 4-rating state, Easy upgrade per (pieceType, exerciseType) bucket, and weak points deterministically', async () => {
  const events: StudyLogEvent[] = [
    {
      id: 'ev-session-1',
      kind: 'session_lifecycle',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      lessonId: 'lesson-f01-vocales',
      action: 'start',
      cardsCompleted: 0,
      totalCardsPlanned: 8,
      at: '2026-11-07T10:00:00.000Z'
    },
    // 5 muestras previas de (kana, P4) con latencia ~2000 ms (1500 + 500)
    ...(['a', 'i', 'u', 'e', 'o'] as const).map((id, idx) => ({
      id: `ev-kana-${idx + 1}`,
      kind: 'attempt' as const,
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: id,
      pieceType: 'kana' as const,
      lessonId: 'lesson-f01-vocales',
      phase: 'practice' as const,
      exerciseType: 'P4' as const,
      cueKind: 'kana' as const,
      expectedScript: 'romaji' as const,
      conversionOn: false,
      at: `2026-11-07T10:0${idx + 1}:00.000Z`,
      rawGiven: id,
      normalizedGiven: id,
      expected: id,
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good' as const,
      confusedWithItemId: null,
      msHastaPrimeraTecla: 1500,
      msEscritura: 500,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION
    })),
    // Un intento de (kana, P2) con 900 ms NO sube a Easy porque el bucket (kana, P2) tiene 0 muestras previas (no mezcla P4 con P2)
    {
      id: 'ev-kana-p2-first',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'i',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'review',
      exerciseType: 'P2',
      cueKind: 'audio',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-07T10:06:00.000Z',
      rawGiven: 'i',
      normalizedGiven: 'い',
      expected: 'い',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 600,
      msEscritura: 300,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    // 6.º intento de (kana, P4) con latencia 900 ms (<= 0.6 * 2000 = 1200 ms) -> sí sube a Easy
    {
      id: 'ev-kana-p4-fast',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'a',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'review',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-11-07T10:07:00.000Z',
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Easy',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 600,
      msEscritura: 300,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'ev-att-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-07T10:08:00.000Z',
      rawGiven: 'iie',
      normalizedGiven: 'いいえ',
      expected: 'いえ',
      correct: false,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Again',
      confusedWithItemId: 'iie',
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'ev-att-3',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P2',
      cueKind: 'audio',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-07T10:09:00.000Z',
      rawGiven: 'ie',
      normalizedGiven: 'いえ',
      expected: 'いえ',
      correct: true,
      usedReveal: true,
      attemptNumber: 2,
      derivedRating: 'Hard',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }
  ];

  for (const ev of events) {
    await appendStudyEvent(ev);
  }

  const stateFirstRun = replayStudyEventsToState(events);

  const jsonBackup = serializeStudyLogToJson(events, 'default');
  const importedEvents = await importStudyLogFromJson(jsonBackup);
  const stateReplayed = replayStudyEventsToState(importedEvents);

  assert.deepEqual(stateReplayed.fsrsCards, stateFirstRun.fsrsCards);
  assert.deepEqual(stateReplayed.attemptCountsByItem, stateFirstRun.attemptCountsByItem);
  assert.equal(stateReplayed.fsrsCards['i']?.lastRating, 'Good');
  assert.equal(stateReplayed.fsrsCards['a']?.lastRating, 'Easy');
  // ev-att-2 (P1 -> production) y ev-att-3 (P2 -> listening) son tarjetas aisladas por modalidad;
  // ambas quedan en Again con reps=1 (el caso same-modality en tarjeta madura se prueba en AUDIT-FIXES)
  assert.equal(stateReplayed.fsrsCards['ie']?.lastRating, 'Again');
  assert.equal(stateReplayed.fsrsCards['ie']?.reps, 1);
  assert.ok((stateReplayed.fsrsCards['ie']?.stabilityDays ?? 0) > 0);
  assert.equal(stateReplayed.lastConfusedByItem['ie'], 'iie');
  assert.equal(
    stateReplayed.validLatenciesByExercise[latencyBucketKey('kana', 'P4')]?.length,
    6
  );
  assert.equal(
    stateReplayed.validLatenciesByExercise[latencyBucketKey('kana', 'P2')]?.length,
    1
  );
});

test('PARTE 3: honest level labels and 20 seeded Spanish glosses', () => {
  assert.equal(formatLocationWithinLevel(lessons[0]!), 'Fundamentos · Paso 1 de 64');

  const n4Status = getLevelHonestStatus('N4', 0);
  assert.equal(n4Status.isInitialContent, false);
  assert.equal(n4Status.labelEs, '0/178 pasos · 1106 ítems');

  const n3Status = getLevelHonestStatus('N3', 0);
  assert.equal(n3Status.isInitialContent, false);
  assert.equal(n3Status.labelEs, '0/124 pasos · 796 ítems');

  const sample20 = sampleOfficialSpanishGlossWords(20, 20261108);
  assert.equal(sample20.length, 20);
  // Misma semilla devuelve exactamente las mismas 20 palabras
  assert.deepEqual(sampleOfficialSpanishGlossWords(20, 20261108), sample20);
});

test('COMPLETITUD (Partes 1–3): 208 kana (104 Hiragana + 104 Katakana), 993 palabras nf01/nf02, 2501 kanji freq 1-2501 y puerta ready', () => {
  const hiraganaCount = items.filter((i) => i.kanaCategory?.startsWith('hiragana-')).length;
  const katakanaCount = items.filter((i) => i.kanaCategory?.startsWith('katakana-')).length;
  assert.equal(hiraganaCount, 104, 'Debe haber exactamente 104 Hiragana (46 básicos + 25 dakuten + 33 yōon)');
  assert.equal(katakanaCount, 104, 'Debe haber exactamente 104 Katakana (46 básicos + 25 dakuten + 33 yōon)');

  const nf01Count = items.filter((i) => i.frequencyBand === 'nf01').length;
  const nf02Count = items.filter((i) => i.frequencyBand === 'nf02').length;
  assert.equal(nf01Count, 498, 'Debe haber 498 palabras nf01 en lecciones');
  assert.equal(nf02Count, 495, 'Debe haber 495 palabras nf02 en lecciones');

  const kanjiAllCount = items.filter((i) => i.kind === 'kanji').length;
  assert.equal(kanjiAllCount, 2501, 'Debe haber 2501 kanji (freq 1-2501) en lecciones');

  // Todas las lecciones programadas tienen ready !== false y entre 4 y 8 ítems
  for (const l of lessons) {
    assert.notEqual(l.ready, false);
    assert.ok(l.itemIds.length >= 4 && l.itemIds.length <= 8);
  }
});

test('UI-ESTUDIO-OPT-01: badgeLabelEs sin códigos internos (P1)-(P6), scriptBadgeEs y detectInputModeMismatchHint en vivo', () => {
  const itemKaku = items.find((it) => it.id === 'kaku')!;
  const exP6 = buildExerciseForItem(itemKaku, 1, { forceExerciseType: 'P6' });
  const exP1 = buildExerciseForItem(itemKaku, 2, { forceExerciseType: 'P1' });
  const exP2 = buildExerciseForItem(itemKaku, 4, { forceExerciseType: 'P2', audioAvailable: true });
  const itemA = items.find((it) => it.id === 'a')!;
  const exP4 = buildExerciseForItem(itemA, 1, { forceExerciseType: 'P4' });

  for (const ex of [exP6, exP1, exP2, exP4]) {
    assert.equal(/\((?:P[1-6])\)/.test(ex.badgeLabelEs), false);
  }
  assert.deepEqual(exP6.scriptBadgeEs, { code: 'ES', labelEs: 'Español directo', tone: 'info' });
  assert.deepEqual(exP1.scriptBadgeEs, { code: 'あ', labelEs: 'Kana automático', tone: 'brand' });
  assert.deepEqual(exP4.scriptBadgeEs, { code: 'abc', labelEs: 'Romaji literal', tone: 'neutral' });

  assert.match(detectInputModeMismatchHint('kaku', itemKaku, exP6) ?? '', /romaji/i);
  assert.match(detectInputModeMismatchHint('かく', itemKaku, exP6) ?? '', /español/i);
  assert.equal(detectInputModeMismatchHint('escribir', itemKaku, exP6), null);
  assert.match(detectInputModeMismatchHint('あ', itemA, exP4) ?? '', /letras latinas/i);
  assert.equal(detectInputModeMismatchHint('a', itemA, exP4), null);

  // En P1/P2 (kana) nunca se muestran sinónimos en español; en P6 sí se muestran deduplicando tildes
  const itemKiku = items.find((it) => it.id === 'kiku')!;
  assert.equal(cleanItemMeaningEs(itemKiku), 'escuchar');
  assert.equal(cleanItemMeaningEs(itemKaku), 'escribir');
  assert.deepEqual(
    filterDistinctSpanishSynonyms(['escuchar', 'oír', 'oir'], 'きく', 'kana'),
    []
  );
  assert.deepEqual(
    filterDistinctSpanishSynonyms(['escuchar', 'oír', 'oir', 'atender'], 'escuchar', 'spanish'),
    ['oír', 'atender']
  );
});

test('GRAMMAR-UI-01: resolveCardBadgeLabel y esquemas Leipzig cubren los 250 ítems gramaticales sin clasificarlos como Palabra', () => {
  const grammarItems = items.filter((it) => it.kind === 'grammar');
  assert.equal(grammarItems.length, 250);
  assert.equal(GRAMMAR_BLOCK_INTRO.disguises.length, 3);

  for (const item of grammarItems) {
    const badge = resolveCardBadgeLabel(item);
    assert.ok(
      badge === 'Partícula' || badge === 'Conector',
      `Ítem gramatical ${item.id} recibió badge inválido: ${badge}`
    );

    const schema = getGrammarTeachingSchema(item);
    assert.ok(schema, `Falta schema gramatical para ${item.id}`);
    assert.ok(schema.formulaSegments.length >= 2);
    assert.ok(schema.examples.length >= 1, `Faltan ejemplos interlineales para ${item.id}`);
    for (const ex of schema.examples) {
      assert.ok(ex.tokens.length >= 2);
      assert.ok(ex.translationEs.length > 0);
    }
  }

  const he = items.find((it) => it.id === 'he-particle')!;
  const heSchema = getGrammarTeachingSchema(he)!;
  assert.equal(heSchema.badgeTypeEs, 'Partícula');
  assert.match(heSchema.pronunciationBadgeEs ?? '', /suena e/i);
  assert.equal(heSchema.keyboardKeyHint, 'he');
  assert.ok(heSchema.orthographyContrast);

  const f03Lesson = lessons.find((l) => l.id === 'lesson-f03-particulas')!;
  const emptySession = replayStudyEventsToState([]).session;
  const f03Deck = buildAdaptiveBatchDeck(emptySession, f03Lesson, []);
  const teachHe = f03Deck.find((c) => c.phase === 'teaching' && c.item.id === 'he-particle');
  assert.equal(teachHe?.badgeLabel, 'Partícula');

  assert.equal(cleanDisplayEs('«ejemplo» «limpio»'), 'ejemplo limpio');
  const serializedGrammar = JSON.stringify({ GRAMMAR_BLOCK_INTRO, GRAMMAR_SCHEMAS });
  assert.equal(/[«»]/.test(serializedGrammar), false, 'No deben quedar comillas angulares «» en esquemas gramaticales');
  assert.equal(/\/[a-z]+\//i.test(serializedGrammar), false, 'No deben quedar barras fonéticas /.../ en esquemas gramaticales');

  const heTextSections = [
    ...heSchema.formulaSegments.map((seg) => seg.sampleJp ?? ''),
    ...heSchema.examples.map((ex) => ex.tokens.map((t) => t.jp).join(' ')),
    heSchema.orthographyContrast?.asConnector.tokens.map((t) => t.jp).join(' ') ?? ''
  ];
  const ekiHeIkuOccurrences = heTextSections.filter((t) => t.replace(/\s+/g, '') === 'えきへいく').length;
  assert.equal(
    ekiHeIkuOccurrences,
    1,
    `he-particle debe mostrar えきへいく una sola vez entre patrón, ejemplos y contraste (encontrado ${ekiHeIkuOccurrences})`
  );

  // Cada oración gramatical apunta a un único archivo WAV dedicado de oración completa (no a palabras concatenadas)
  assert.ok(GRAMMAR_BLOCK_INTRO.demoExamples.length >= 4, 'Intro debe ofrecer al menos 4 ejemplos interactivos');
  for (const demoEx of GRAMMAR_BLOCK_INTRO.demoExamples) {
    const sentenceAudioId = demoEx.sentenceAudioAssetId;
    if (!sentenceAudioId || !sentenceAudioId.startsWith('gram-sent-')) {
      assert.fail(`El ejemplo "${demoEx.translationEs}" debe usar un audio dedicado gram-sent-*`);
    }
    assert.ok(
      AUDIO_MANIFEST.entries[sentenceAudioId],
      `Audio de oración faltante en manifest: ${sentenceAudioId}`
    );
    const assetIds = resolveExampleAudioAssetIds(demoEx.tokens);
    assert.equal(assetIds.length, demoEx.tokens.length);
  }
  for (const disguise of GRAMMAR_BLOCK_INTRO.disguises) {
    assert.ok(AUDIO_MANIFEST.entries[disguise.particleAudioAssetId]);
    assert.ok(
      disguise.exampleAudioAssetId.startsWith('gram-sent-'),
      `El disfraz ${disguise.jp} debe usar un audio único gram-sent-*`
    );
    assert.ok(AUDIO_MANIFEST.entries[disguise.exampleAudioAssetId]);
  }
  for (const schema of Object.values(GRAMMAR_SCHEMAS)) {
    for (const ex of schema.examples) {
      const exAudioId = ex.sentenceAudioAssetId;
      if (!exAudioId || !exAudioId.startsWith('gram-sent-')) {
        assert.fail(`${schema.itemId} ("${ex.translationEs}") debe tener sentenceAudioAssetId dedicado`);
      }
      assert.ok(AUDIO_MANIFEST.entries[exAudioId]);
    }
    if (schema.orthographyContrast) {
      const connId = schema.orthographyContrast.asConnector.audioAssetId;
      assert.ok(
        connId && (connId.startsWith('gram-sent-') || connId.startsWith('gram-frag-')),
        `${schema.itemId} contraste debe tener audioAssetId único`
      );
      assert.ok(AUDIO_MANIFEST.entries[connId]);
    }
  }
  for (const pid of ['wa-particle', 'wo-particle', 'he-particle', 'no-particle', 'desu-copula']) {
    const sc = GRAMMAR_SCHEMAS[pid]!;
    assert.ok(sc.examples.length >= 3, `${pid} debe tener al menos 3 ejemplos`);
    assert.ok(sc.wordTransform, `${pid} debe definir wordTransform`);
    const wtAudio = sc.wordTransform.transformedExample.sentenceAudioAssetId;
    assert.ok(
      wtAudio && AUDIO_MANIFEST.entries[wtAudio],
      `${pid}.wordTransform debe apuntar a un audio válido en AUDIO_MANIFEST`
    );
  }
});

test('FSRS-RECOVERY-01: getFsrsRecoveryMode / setFsrsRecoveryMode son seguros en SSR/Node, persisten en localStorage y ajustan la retención a 0.86', () => {
  const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;
  try {
    // Sin localStorage (entorno SSR/Node puro)
    delete (globalThis as { localStorage?: Storage }).localStorage;
    assert.equal(getFsrsRecoveryMode(), false);
    assert.doesNotThrow(() => setFsrsRecoveryMode(true));
    assert.equal(getFsrsRecoveryMode(), false);

    // Con localStorage simulado
    const store = new Map<string, string>();
    (globalThis as { localStorage?: Storage }).localStorage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      }
    };

    assert.equal(getFsrsRecoveryMode(), false);
    setFsrsRecoveryMode(true);
    assert.equal(store.get(FSRS_RECOVERY_MODE_STORAGE_KEY), 'true');
    assert.equal(getFsrsRecoveryMode(), true);

    const sampleEvents: StudyLogEvent[] = [
      {
        id: 'rec-ev-1',
        kind: 'attempt',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: 'p1',
        itemId: 'a',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'practice',
        at: '2026-10-01T10:00:00.000Z',
        rawGiven: 'a',
        normalizedGiven: 'a',
        expected: 'a',
        correct: true,
        usedReveal: false,
        attemptNumber: 1,
        derivedRating: 'Good',
        confusedWithItemId: null,
        exerciseType: 'P4',
        cueKind: 'kana',
        expectedScript: 'romaji',
        conversionOn: false
      },
      {
        id: 'rec-ev-2',
        kind: 'attempt',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: 'p1',
        itemId: 'a',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'review',
        at: '2026-10-02T10:00:00.000Z',
        rawGiven: 'a',
        normalizedGiven: 'a',
        expected: 'a',
        correct: true,
        usedReveal: false,
        attemptNumber: 2,
        derivedRating: 'Good',
        confusedWithItemId: null,
        exerciseType: 'P4',
        cueKind: 'kana',
        expectedScript: 'romaji',
        conversionOn: false
      }
    ];

    setFsrsRecoveryMode(false);
    const normalState = replayStudyEventsToState(sampleEvents);
    setFsrsRecoveryMode(true);
    const recoveryState = replayStudyEventsToState(sampleEvents);

    const normalDueMs = Date.parse(normalState.fsrsCards['a']!.dueIso);
    const recoveryDueMs = Date.parse(recoveryState.fsrsCards['a']!.dueIso);
    assert.ok(
      recoveryDueMs > normalDueMs,
      `El modo recuperación (0.86) debe espaciar más el próximo repaso (${recoveryState.fsrsCards['a']!.dueIso}) que el modo normal (${normalState.fsrsCards['a']!.dueIso})`
    );

    setFsrsRecoveryMode(false);
    assert.equal(getFsrsRecoveryMode(), false);
  } finally {
    if (originalLocalStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
    }
  }
});

test('ANTI-BURNOUT-01: buildAdaptiveBatchDeck congela tarjetas nuevas ante >= 25 repasos vencidos y aplica sibling burying diario', () => {
  // Tomamos 26 ítems antiguos (hace 30 días) para superar backlogFreezeNewThreshold (25)
  // y 1 ítem reciente (hace 2 horas) que debe quedar enterrado por sibling burying.
  const oldIso = new Date(Date.now() - 30 * 24 * 3600_000).toISOString();
  const recentIso = new Date(Date.now() - 2 * 3600_000).toISOString();

  const candidateIds = Array.from(
    new Set(lessons.slice(0, 6).flatMap((l) => l.itemIds))
  ).slice(0, 27);
  const candidateItems = candidateIds
    .map((id) => items.find((it) => it.id === id))
    .filter((it): it is NonNullable<typeof it> => Boolean(it));
  assert.ok(candidateItems.length === 27, 'Se requieren 27 ítems de lecciones iniciales');

  const targetLesson =
    lessons.find((l) => !l.itemIds.some((id) => candidateIds.includes(id))) ??
    lessons[lessons.length - 1]!;

  const events: StudyLogEvent[] = candidateItems.map((it, idx) => {
    const pType = classifyPieceType(it);
    const exType: ExerciseType = pType === 'kana' ? 'P4' : 'P1';
    return {
      id: `ab-ev-${idx}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'p1',
      itemId: it.id,
      pieceType: pType,
      lessonId: lessons[0]!.id,
      phase: 'practice',
      at: idx === 26 ? recentIso : oldIso,
      rawGiven: pType === 'kana' ? (it.romaji ?? it.jp) : it.jp,
      normalizedGiven: pType === 'kana' ? (it.romaji ?? it.jp) : it.jp,
      expected: pType === 'kana' ? (it.romaji ?? it.jp) : it.jp,
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      exerciseType: exType,
      cueKind: pType === 'kana' ? 'kana' : 'meaning',
      expectedScript: pType === 'kana' ? 'romaji' : 'kana',
      conversionOn: pType !== 'kana'
    };
  });

  const state = replayStudyEventsToState(events);
  const deck = buildAdaptiveBatchDeck(state.session, targetLesson, state.weakPoints, {
    exposedItemIds: state.exposedItemIds,
    fsrsCardsByItemModality: state.fsrsCardsByItemModality,
    shuffleSeed: 7
  });

  // 1. Con >= 25 tarjetas vencidas, no debe haber tarjetas nuevas ni de enseñanza
  assert.equal(
    deck.some((c) => c.phase === 'teaching' || c.reason === 'nuevo'),
    false,
    'No deben introducirse tarjetas nuevas cuando hay >= 25 repasos vencidos'
  );
  assert.ok(deck.length > 0, 'Debe mantenerse la cola de repasos para vaciar el backlog');

  // 2. El ítem estudiado hace 2 horas debe estar enterrado por sibling burying (ventana 20h)
  const recentItemId = candidateItems[26]!.id;
  assert.equal(
    deck.some((c) => c.item.id === recentItemId),
    false,
    `El ítem reciente (${recentItemId}) debe quedar pospuesto por sibling burying`
  );
});

test('F03-GRAMMAR-PACING-01: buildAdaptiveBatchDeck dosifica lesson-f03-particulas en 5 oleadas 1-a-1 sin juntar teaching consecutivos', () => {
  const f03Lesson = lessons.find((l) => l.id === 'lesson-f03-particulas')!;
  const emptySession = replayStudyEventsToState([]).session;
  const deck = buildAdaptiveBatchDeck(emptySession, f03Lesson, [], { shuffleSeed: 11 });

  const teachIndices = deck
    .map((card, idx) => ({ card, idx }))
    .filter(({ card }) => card.phase === 'teaching');

  assert.equal(teachIndices.length, 5, 'Debe haber exactamente 5 exposiciones teaching en F03');
  for (let i = 0; i < teachIndices.length; i++) {
    const { card, idx } = teachIndices[i]!;
    assert.equal(card.waveLabelEs, `Ola ${i + 1}/5`);
    const nextCard = deck[idx + 1];
    assert.ok(nextCard, `Debe haber práctica inmediatamente después de ${card.item.id}`);
    assert.equal(nextCard.phase, 'practice', `No debe haber dos teaching seguidos tras ${card.item.id}`);
    assert.equal(nextCard.item.id, card.item.id, `prac1 inmediato debe corresponder a ${card.item.id}`);
    assert.equal(nextCard.exerciseSlotNumber, 1);
  }
});

test('F03-GRAMMAR-EXERCISES-01: conectores de F03 usan secuencia P6 -> P5 -> P1 (nunca P2) y rotan ejemplos sin copia', () => {
  const f03Ids = ['wa-particle', 'wo-particle', 'he-particle', 'no-particle', 'desu-copula'];
  for (const id of f03Ids) {
    const item = items.find((it) => it.id === id)!;
    assert.equal(chooseExerciseType(item, 1, { audioAvailable: true }), 'P6');
    assert.equal(chooseExerciseType(item, 2, { audioAvailable: true, lastExerciseType: 'P6' }), 'P5');
    assert.equal(chooseExerciseType(item, 3, { audioAvailable: true, lastExerciseType: 'P5' }), 'P1');

    const ex1 = buildExerciseForItem(item, 1, { forceExerciseType: 'P5' });
    const ex2 = buildExerciseForItem(item, 2, { forceExerciseType: 'P5' });
    const ex3 = buildExerciseForItem(item, 3, { forceExerciseType: 'P5' });

    assert.equal(ex1.exerciseType, 'P5');
    assert.ok(ex1.cuePrimaryText.includes('［ ＿＿ ］'));
    assert.notEqual(ex1.cuePrimaryText, ex2.cuePrimaryText);
    assert.notEqual(ex2.cuePrimaryText, ex3.cuePrimaryText);

    for (const ex of [ex1, ex2, ex3]) {
      assert.equal(
        doesCueContainAnswer([ex.cuePrimaryText, ex.cueSecondaryText], ex.acceptedAnswers).violates,
        false,
        `P5 de ${id} no debe filtrar la respuesta en ${ex.cuePrimaryText}`
      );
    }
  }
});

test('FASE-2-GRAMMAR-MIXED-WAVE-01: ítem grammar en lección mixta entra con ola de tamaño 1 y arranca en P6 antes que P5', () => {
  const wordItemA = items.find((it) => it.kind === 'word' || it.kind === 'kword')!;
  const wordItemB = items.find((it) => (it.kind === 'word' || it.kind === 'kword') && it.id !== wordItemA.id)!;
  const grammarItem = items.find((it) => it.id === 'wa-particle')!;
  const baseLesson = lessons.find((l) => l.id === 'lesson-f03-particulas')!;
  const mixedLesson = {
    ...baseLesson,
    id: 'lesson-test-mixed-grammar',
    itemIds: [wordItemA.id, wordItemB.id, grammarItem.id]
  };

  const emptySession = replayStudyEventsToState([]).session;
  const deck = buildAdaptiveBatchDeck(emptySession, mixedLesson, [], { shuffleSeed: 7 });

  const grammarTeachIdx = deck.findIndex((c) => c.phase === 'teaching' && c.item.id === grammarItem.id);
  assert.ok(grammarTeachIdx >= 0, 'El ítem grammar debe tener su propia tarjeta teaching');
  assert.equal(deck[grammarTeachIdx]!.waveLabelEs, 'Ola 2/2');

  const nextAfterGrammarTeach = deck[grammarTeachIdx + 1];
  assert.ok(nextAfterGrammarTeach, 'Debe haber práctica inmediatamente después del teaching grammar');
  assert.equal(nextAfterGrammarTeach.phase, 'practice');
  assert.equal(nextAfterGrammarTeach.item.id, grammarItem.id);
  assert.equal(nextAfterGrammarTeach.exerciseSlotNumber, 1);

  assert.equal(chooseExerciseType(grammarItem, 1, { audioAvailable: true }), 'P6');
  assert.equal(chooseExerciseType(grammarItem, 2, { audioAvailable: true, lastExerciseType: 'P6' }), 'P5');
});

test('FASE-2: FSRS aísla tarjetas por (itemId, modality) sin inflación cruzada y resume por mínimo', () => {
  const baseEvents: StudyLogEvent[] = [
    {
      id: 'mod-p6-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'p-mod',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-11-01T10:00:00.000Z',
      rawGiven: 'casa',
      normalizedGiven: 'casa',
      expected: 'casa',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'mod-p6-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'p-mod',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'review',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-11-05T10:00:00.000Z',
      rawGiven: 'casa',
      normalizedGiven: 'casa',
      expected: 'casa',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'mod-p1-fail',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'p-mod',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-11-05T10:05:00.000Z',
      rawGiven: 'ai',
      normalizedGiven: 'あい',
      expected: 'いえ',
      correct: false,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Again',
      confusedWithItemId: 'ai',
      versionPolitica: CURRENT_POLICY_VERSION
    }
  ];

  const replayed = replayStudyEventsToState(baseEvents);
  const p6Card = replayed.fsrsCardsByItemModality['ie::reading-meaning'];
  const p1Card = replayed.fsrsCardsByItemModality['ie::production'];
  const p2Card = replayed.fsrsCardsByItemModality['ie::listening'];

  assert.ok(p6Card, 'Debe existir tarjeta P6');
  assert.ok(p1Card, 'Debe existir tarjeta P1');
  assert.equal(p2Card, undefined, 'P2 no debe crearse ni adelantarse por acertar P6');
  assert.ok(
    p6Card.stabilityDays > p1Card.stabilityDays,
    'Acertar P6 no debe inflar la estabilidad de P1'
  );
  assert.equal(
    replayed.fsrsCards['ie']?.stabilityDays,
    p1Card.stabilityDays,
    'El resumen agregado fsrsCards[itemId] debe reflejar la mínima estabilidad (conservador)'
  );
  assert.equal(typeof replayed.fireImplicitCredits, 'object');
});

test('AUDIT-FIXES: usedReveal resetea estabilidad en tarjeta madura y HW crea tarjeta handwriting aislada', () => {
  const matureEvents: StudyLogEvent[] = [
    {
      id: 'af-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-10-01T10:00:00.000Z',
      rawGiven: 'casa',
      normalizedGiven: 'casa',
      expected: 'casa',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'af-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'review',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-10-06T10:00:00.000Z',
      rawGiven: 'casa',
      normalizedGiven: 'casa',
      expected: 'casa',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'af-3',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'review',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-10-20T10:00:00.000Z',
      rawGiven: 'casa',
      normalizedGiven: 'casa',
      expected: 'casa',
      correct: true,
      usedReveal: true,
      attemptNumber: 3,
      derivedRating: 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'af-4',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'ie',
      pieceType: 'palabra',
      lessonId: 'lesson-f01-palabras',
      phase: 'practice',
      exerciseType: 'HW',
      cueKind: 'kana',
      expectedScript: 'kana',
      conversionOn: false,
      at: '2026-10-21T10:00:00.000Z',
      rawGiven: 'いえ',
      normalizedGiven: 'いえ',
      expected: 'いえ',
      correct: true,
      usedReveal: false,
      attemptNumber: 4,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }
  ];

  const beforeReveal = replayStudyEventsToState(matureEvents.slice(0, 2));
  const afterReveal = replayStudyEventsToState(matureEvents);
  const p6Before = beforeReveal.fsrsCardsByItemModality['ie::reading-meaning']!;
  const p6After = afterReveal.fsrsCardsByItemModality['ie::reading-meaning']!;
  const hwCard = afterReveal.fsrsCardsByItemModality['ie::handwriting']!;

  assert.ok(p6After.stabilityDays < p6Before.stabilityDays, 'usedReveal debe reducir estabilidad en tarjeta madura');
  assert.equal(p6After.lastRating, 'Again');
  assert.ok(p6After.lapses >= 1, 'usedReveal debe registrar un lapso en FSRS');
  assert.ok(hwCard, 'HW debe crear una tarjeta FSRS aislada bajo ::handwriting');
  assert.equal(hwCard.reps, 1);
  assert.equal(hwCard.lastRating, 'Good');
  assert.equal(afterReveal.fireImplicitCredits['ie'], undefined, 'HW no debe emitir crédito FIRe');
});

test('FASE 1: applyStudyEventToState mantiene paridad profunda exacta con replayStudyEventsToState y preserva referencias en exposure/legacy-copy', () => {
  const firstLesson = lessons[0]!;
  const itemIds = firstLesson.itemIds;
  const events: StudyLogEvent[] = [
    {
      id: 'eq-start-1',
      kind: 'session_lifecycle',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      lessonId: firstLesson.id,
      action: 'start',
      cardsCompleted: 0,
      totalCardsPlanned: 10,
      at: '2026-12-01T10:00:00.000Z'
    },
    {
      id: 'eq-exp-1',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'teaching',
      at: '2026-12-01T10:00:05.000Z'
    },
    {
      id: 'eq-legacy-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: 'legacy-copy',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-12-01T10:00:10.000Z',
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }
  ];

  // Agregar intentos día 1 y día 2 para completar la lección y activar confusiones/puntos débiles
  let seq = 1;
  for (const [idx, itemId] of itemIds.entries()) {
    events.push({
      id: `eq-att-d1-${seq++}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: idx % 2 === 0 ? 'P4' : 'P2',
      cueKind: idx % 2 === 0 ? 'kana' : 'audio',
      expectedScript: idx % 2 === 0 ? 'romaji' : 'kana',
      conversionOn: idx % 2 !== 0,
      at: `2026-12-01T10:01:${String(10 + idx).padStart(2, '0')}.000Z`,
      rawGiven: 'x',
      normalizedGiven: 'x',
      expected: 'x',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 700 + idx * 50,
      msEscritura: 300,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION
    });
  }

  // Confusión repetida en itemIds[0]
  events.push(
    {
      id: `eq-att-conf-1`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-12-01T10:02:00.000Z',
      rawGiven: 'o',
      normalizedGiven: 'o',
      expected: 'a',
      correct: false,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Again',
      confusedWithItemId: itemIds[itemIds.length - 1]!,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: `eq-att-conf-2`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-12-01T10:02:10.000Z',
      rawGiven: 'o',
      normalizedGiven: 'o',
      expected: 'a',
      correct: false,
      usedReveal: false,
      attemptNumber: 3,
      derivedRating: 'Again',
      confusedWithItemId: itemIds[itemIds.length - 1]!,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: `eq-att-retry`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-12-01T10:02:30.000Z',
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      isSecondAttemptInCard: true,
      attemptNumber: 4,
      derivedRating: 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: `eq-att-reveal`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: itemIds[1] ?? itemIds[0]!,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'practice',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      at: '2026-12-01T10:03:00.000Z',
      rawGiven: 'i',
      normalizedGiven: 'i',
      expected: 'i',
      correct: true,
      usedReveal: true,
      attemptNumber: 2,
      derivedRating: 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }
  );

  // Día 2: aciertos independientes adicionales para completar la lección
  for (const [idx, itemId] of itemIds.entries()) {
    events.push({
      id: `eq-att-d2-${seq++}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId,
      pieceType: 'kana',
      lessonId: firstLesson.id,
      phase: 'review',
      exerciseType: idx % 2 === 0 ? 'P2' : 'P4',
      cueKind: idx % 2 === 0 ? 'audio' : 'kana',
      expectedScript: idx % 2 === 0 ? 'kana' : 'romaji',
      conversionOn: idx % 2 === 0,
      at: `2026-12-02T10:01:${String(10 + idx).padStart(2, '0')}.000Z`,
      rawGiven: 'x',
      normalizedGiven: 'x',
      expected: 'x',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 600,
      msEscritura: 250,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION
    });
  }

  events.push({
    id: 'eq-complete-1',
    kind: 'session_lifecycle',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    profileId: 'default',
    lessonId: firstLesson.id,
    action: 'complete',
    cardsCompleted: itemIds.length,
    totalCardsPlanned: itemIds.length,
    at: '2026-12-02T10:05:00.000Z'
  });

  // Incluir también palabras P1/P5/P6 para cubrir distintas modalidades
  const wordLesson = lessons.find((l) => l.id === 'lesson-f01-palabras') ?? lessons[1]!;
  const wordItem = wordLesson.itemIds[0]!;
  events.push(
    {
      id: 'eq-word-p6',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: wordItem,
      pieceType: 'palabra',
      lessonId: wordLesson.id,
      phase: 'practice',
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      at: '2026-12-03T10:00:00.000Z',
      rawGiven: 'azul',
      normalizedGiven: 'azul',
      expected: 'azul',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'eq-word-p1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: wordItem,
      pieceType: 'palabra',
      lessonId: wordLesson.id,
      phase: 'review',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-12-04T10:00:00.000Z',
      rawGiven: 'ao',
      normalizedGiven: 'あお',
      expected: 'あお',
      correct: true,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    },
    {
      id: 'eq-word-p5',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: wordItem,
      pieceType: 'palabra',
      lessonId: wordLesson.id,
      phase: 'review',
      exerciseType: 'P5',
      cueKind: 'cloze',
      expectedScript: 'kana',
      conversionOn: true,
      at: '2026-12-05T10:00:00.000Z',
      rawGiven: 'ao',
      normalizedGiven: 'あお',
      expected: 'あお',
      correct: true,
      usedReveal: false,
      attemptNumber: 3,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }
  );

  const replayed = replayStudyEventsToState(events);
  let incremental = createEmptyReplayedState();
  let expPrevState: ReturnType<typeof createEmptyReplayedState> | null = null;
  let expNextState: ReturnType<typeof createEmptyReplayedState> | null = null;
  let legacyPrevState: ReturnType<typeof createEmptyReplayedState> | null = null;
  let legacyNextState: ReturnType<typeof createEmptyReplayedState> | null = null;

  for (const ev of events) {
    const prev = incremental;
    incremental = applyStudyEventToState(prev, ev);
    if (ev.id === 'eq-exp-1') {
      expPrevState = prev;
      expNextState = incremental;
    }
    if (ev.id === 'eq-legacy-1') {
      legacyPrevState = prev;
      legacyNextState = incremental;
    }
  }

  assert.deepEqual(
    { ...incremental, session: { ...incremental.session, updatedAt: replayed.session.updatedAt } },
    replayed,
    'El estado incremental debe coincidir exactamente con replayStudyEventsToState'
  );
  assert.ok(expPrevState && expNextState);
  assert.equal(expNextState.fsrsCardsByItemModality, expPrevState.fsrsCardsByItemModality);
  assert.equal(expNextState.fsrsCards, expPrevState.fsrsCards);
  assert.equal(expNextState.session.attempts, expPrevState.session.attempts);
  assert.equal(expNextState.weakPoints, expPrevState.weakPoints);
  assert.ok(legacyPrevState && legacyNextState);
  assert.equal(legacyNextState, legacyPrevState);
});

test('FIX IDB v3: migra registros legacy sin profileId o vacío a default para no ocultarlos en by_profileId', async () => {
  const { IDBFactory: FakeIDBFactory, IDBKeyRange: FakeIDBKeyRange } = await import('fake-indexeddb');
  const prevIndexedDb = globalThis.indexedDB;
  const prevKeyRange = globalThis.IDBKeyRange;

  try {
    const fakeFactory = new FakeIDBFactory();
    globalThis.indexedDB = fakeFactory;
    globalThis.IDBKeyRange = FakeIDBKeyRange;

    // Sembrar base v1 (sin índice by_profileId) con registros legacy sin profileId y con profileId vacío
    await new Promise<void>((resolve, reject) => {
      const openReq = fakeFactory.open('shirube_event_log_db_v1', 1);
      openReq.onupgradeneeded = () => {
        const db = openReq.result;
        const store = db.createObjectStore('events', { keyPath: 'id' });
        store.createIndex('by_at', 'at', { unique: false });
      };
      openReq.onsuccess = () => {
        const db = openReq.result;
        const tx = db.transaction('events', 'readwrite');
        const store = tx.objectStore('events');
        store.put({
          id: 'legacy-missing-profile',
          kind: 'exposure',
          schemaVersion: STUDY_LOG_SCHEMA_VERSION,
          itemId: 'a',
          pieceType: 'kana',
          lessonId: 'lesson-f01-vocales',
          phase: 'teaching',
          at: '2026-10-01T10:00:00.000Z'
        });
        store.put({
          id: 'legacy-empty-profile',
          kind: 'exposure',
          schemaVersion: STUDY_LOG_SCHEMA_VERSION,
          profileId: '',
          itemId: 'i',
          pieceType: 'kana',
          lessonId: 'lesson-f01-vocales',
          phase: 'teaching',
          at: '2026-10-01T10:01:00.000Z'
        });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      openReq.onerror = () => reject(openReq.error);
    });

    const loaded = await loadAllStudyEvents('perfil-principal');
    const loadedIds = loaded.map((ev) => ev.id);
    assert.ok(loadedIds.includes('legacy-missing-profile'));
    assert.ok(loadedIds.includes('legacy-empty-profile'));

    // Verificar directamente en el índice by_profileId bajo 'default'
    const defaultIndexedIds = await new Promise<string[]>((resolve, reject) => {
      const openReq = fakeFactory.open('shirube_event_log_db_v1', 3);
      openReq.onsuccess = () => {
        const db = openReq.result;
        const tx = db.transaction('events', 'readonly');
        const index = tx.objectStore('events').index('by_profileId');
        const req = index.getAll(FakeIDBKeyRange.only('default'));
        req.onsuccess = () => {
          const rows = (req.result as Array<{ id: string }>) ?? [];
          db.close();
          resolve(rows.map((r) => r.id));
        };
        req.onerror = () => {
          db.close();
          reject(req.error);
        };
      };
      openReq.onerror = () => reject(openReq.error);
    });

    assert.ok(defaultIndexedIds.includes('legacy-missing-profile'));
    assert.ok(defaultIndexedIds.includes('legacy-empty-profile'));
  } finally {
    globalThis.indexedDB = prevIndexedDb;
    globalThis.IDBKeyRange = prevKeyRange;
  }
});

test('FASE 1 FSRS-6: scheduler usa modelo FSRS-6 explícito con 21 pesos y respeta techo de retención en recoveryMode', async () => {
  const {
    ACTIVE_FSRS_MODEL_VERSION,
    createShirubeScheduler,
    FSRS6_EXPECTED_WEIGHT_COUNT,
    getSchedulerForModality,
    MEMORY_POLICY,
    resolveModalityRetention
  } = await import('../course/fsrs-scheduler');
  const { FSRS6_DEFAULT_WEIGHTS } = await import('ts-fsrs/models/fsrs-6');

  assert.equal(MEMORY_POLICY.modelVersion, 'FSRS-6');
  assert.equal(ACTIVE_FSRS_MODEL_VERSION, 'fsrs-6');

  const scheduler = createShirubeScheduler();
  assert.equal(scheduler.parameters.w.length, FSRS6_EXPECTED_WEIGHT_COUNT);
  assert.deepEqual(scheduler.parameters.w, FSRS6_DEFAULT_WEIGHTS);
  assert.equal(scheduler.parameters.enable_fuzz, false);
  assert.equal(scheduler.parameters.enable_short_term, true);
  assert.deepEqual(scheduler.parameters.learning_steps, ['1m', '10m']);
  assert.deepEqual(scheduler.parameters.relearning_steps, ['10m']);
  assert.equal(scheduler.parameters.maximum_interval, 36500);

  // Recovery retention nunca supera la meta de la modalidad activa
  assert.equal(resolveModalityRetention('kana-reading', false), 0.88);
  assert.equal(resolveModalityRetention('kana-reading', true), 0.86);
  assert.equal(resolveModalityRetention('handwriting', false), 0.8);
  assert.equal(resolveModalityRetention('handwriting', true), 0.8);
  assert.equal(resolveModalityRetention('production', true), 0.82);

  // Caché en memoria por (modality, recoveryMode)
  assert.equal(
    getSchedulerForModality('handwriting', { recoveryMode: false }),
    getSchedulerForModality('handwriting', { recoveryMode: false })
  );
  assert.notEqual(
    getSchedulerForModality('handwriting', { recoveryMode: false }),
    getSchedulerForModality('kana-reading', { recoveryMode: false })
  );
});

test('FASE 1 DETERMINISMO: eventos con mismo timestamp y distinto id producen exactamente el mismo estado en cualquier permutación', () => {
  const sameAt = '2026-12-10T12:00:00.000Z';
  const evA: StudyLogEvent = {
    id: 'evt-alpha',
    kind: 'attempt',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    profileId: 'default',
    itemId: 'a',
    pieceType: 'kana',
    lessonId: 'lesson-f01-vocales',
    phase: 'practice',
    exerciseType: 'P4',
    cueKind: 'kana',
    expectedScript: 'romaji',
    conversionOn: false,
    at: sameAt,
    rawGiven: 'a',
    normalizedGiven: 'a',
    expected: 'a',
    correct: true,
    usedReveal: false,
    attemptNumber: 1,
    derivedRating: 'Good',
    confusedWithItemId: null,
    versionPolitica: CURRENT_POLICY_VERSION
  };
  const evB: StudyLogEvent = {
    id: 'evt-beta',
    kind: 'attempt',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    profileId: 'default',
    itemId: 'a',
    pieceType: 'kana',
    lessonId: 'lesson-f01-vocales',
    phase: 'practice',
    exerciseType: 'P4',
    cueKind: 'kana',
    expectedScript: 'romaji',
    conversionOn: false,
    at: sameAt,
    rawGiven: 'x',
    normalizedGiven: 'x',
    expected: 'a',
    correct: false,
    usedReveal: false,
    attemptNumber: 2,
    derivedRating: 'Again',
    confusedWithItemId: null,
    versionPolitica: CURRENT_POLICY_VERSION
  };

  const stateAB = replayStudyEventsToState([evA, evB]);
  const stateBA = replayStudyEventsToState([evB, evA]);

  assert.deepEqual(
    { ...stateBA, session: { ...stateBA.session, updatedAt: stateAB.session.updatedAt } },
    stateAB
  );
  // Orden canónico: evt-alpha (Good) antes de evt-beta (Again), por lo que lastRating final es Again
  assert.equal(stateAB.fsrsCardsByItemModality['a::kana-reading']?.lastRating, 'Again');
  assert.equal(stateBA.fsrsCardsByItemModality['a::kana-reading']?.lastRating, 'Again');
});

test('FASE 1 RETENCION POR MODALIDAD: handwriting (0.80) programa intervalos mayores que kana-reading (0.88) ante la misma secuencia Good', () => {
  const baseMs = Date.parse('2026-11-01T10:00:00.000Z');
  const offsetsMinutes = [0, 11, 2 * 1440, 10 * 1440];
  const makeGoodEvents = (prefix: string, exType: 'HW' | 'P4', expectedScript: 'kana' | 'romaji'): StudyLogEvent[] =>
    offsetsMinutes.map((min, idx) => ({
      id: `${prefix}-${idx + 1}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'a',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: idx === 0 ? 'practice' : 'review',
      exerciseType: exType,
      cueKind: 'kana',
      expectedScript,
      conversionOn: false,
      at: new Date(baseMs + min * 60_000).toISOString(),
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      attemptNumber: idx + 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    }));

  const hwState = replayStudyEventsToState(makeGoodEvents('ret-hw', 'HW', 'kana'));
  const kanaState = replayStudyEventsToState(makeGoodEvents('ret-kana', 'P4', 'romaji'));

  const hwCard = hwState.fsrsCardsByItemModality['a::handwriting']!;
  const kanaCard = kanaState.fsrsCardsByItemModality['a::kana-reading']!;
  assert.ok(hwCard && kanaCard);

  const lastEventMs = baseMs + offsetsMinutes[offsetsMinutes.length - 1]! * 60_000;
  const hwIntervalDays = (Date.parse(hwCard.dueIso) - lastEventMs) / 86_400_000;
  const kanaIntervalDays = (Date.parse(kanaCard.dueIso) - lastEventMs) / 86_400_000;
  assert.ok(
    hwIntervalDays > kanaIntervalDays,
    `handwriting (${hwIntervalDays.toFixed(2)} d) debe programar intervalo mayor que kana-reading (${kanaIntervalDays.toFixed(2)} d)`
  );
});

test('FASE 1 LEECHES GRANULARES: cruzar umbral en handwriting solo suspende item::handwriting y deja activa item::kana-reading', async () => {
  const { buildReviewQueueFromCards, getSuspendedLeechCards } = await import('../course/reviews');
  const events: StudyLogEvent[] = [];
  let cursorMs = Date.parse('2026-10-01T10:00:00.000Z');
  let seq = 1;

  const pushAttempt = (
    exType: 'HW' | 'P4',
    correct: boolean,
    advanceMs: number
  ) => {
    cursorMs += advanceMs;
    events.push({
      id: `leech-${seq++}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId: 'a',
      pieceType: 'kana',
      lessonId: 'lesson-f01-vocales',
      phase: 'review',
      exerciseType: exType,
      cueKind: 'kana',
      expectedScript: exType === 'HW' ? 'kana' : 'romaji',
      conversionOn: false,
      at: new Date(cursorMs).toISOString(),
      rawGiven: correct ? 'a' : 'x',
      normalizedGiven: correct ? 'a' : 'x',
      expected: 'a',
      correct,
      usedReveal: false,
      attemptNumber: seq,
      derivedRating: correct ? 'Good' : 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    });
  };

  // Graduar a::kana-reading (activa)
  pushAttempt('P4', true, 0);
  pushAttempt('P4', true, 15 * 60_000);

  // Provocar 5 lapsos en a::handwriting (umbral HW = 5) dentro de 30 d (recentLapses30d >= 3)
  for (let i = 0; i < 5; i++) {
    pushAttempt('HW', true, 15 * 60_000);
    pushAttempt('HW', true, 15 * 60_000);
    pushAttempt('HW', false, 24 * 60 * 60_000);
  }

  const state = replayStudyEventsToState(events);
  const hwCard = state.fsrsCardsByItemModality['a::handwriting']!;
  const kanaCard = state.fsrsCardsByItemModality['a::kana-reading']!;

  assert.equal(hwCard.lapses >= 5, true, `Se esperaban >=5 lapsos en HW, obtuvo ${hwCard.lapses}`);
  assert.equal(hwCard.leechSuspended, true, 'a::handwriting debe quedar leechSuspended: true');
  assert.equal(kanaCard.leechSuspended, false, 'a::kana-reading debe seguir activa');
  assert.ok((hwCard.recentLapseTimestamps?.length ?? 0) >= 3);

  const suspendedList = getSuspendedLeechCards(state.fsrsCardsByItemModality);
  assert.deepEqual(
    suspendedList.map((e) => e.key),
    ['a::handwriting']
  );

  // La cola regular excluye handwriting suspendida pero mantiene la modalidad receptiva de 'a'
  const queue = buildReviewQueueFromCards(
    state.session,
    state.fsrsCardsByItemModality,
    new Date(cursorMs + 30 * 86_400_000)
  );
  const entriesForA = [...queue.dueNow, ...queue.dueSoon, ...queue.stable].filter(
    (r) => r.item.id === 'a'
  );
  assert.equal(
    entriesForA.some((r) => r.fsrsModality === 'handwriting'),
    false,
    'a::handwriting suspendida no debe entrar en la cola regular'
  );
  assert.equal(
    entriesForA.some((r) => r.fsrsModality === 'kana-reading'),
    true,
    'a::kana-reading activa debe seguir en la cola regular'
  );
});

test('FASE 1 DISPERSION + DESBLOQUEO + PARIDAD: lote mixto con hermanos, lapsos y dispersión dueEffectiveAt mantiene paridad replay vs incremental', async () => {
  const { isDerivedModalityUnlockedForItem } = await import('../course/eligibility');
  const { buildReviewQueueFromCards } = await import('../course/reviews');

  const events: StudyLogEvent[] = [];
  const t0 = Date.parse('2026-10-01T10:00:00.000Z');
  let idSeq = 1;
  const add = (
    itemId: string,
    exType: 'P6' | 'P4' | 'P1' | 'P2' | 'HW',
    correct: boolean,
    atMs: number,
    pieceType: 'palabra' | 'kana' = 'palabra'
  ) => {
    events.push({
      id: `mix-${String(idSeq++).padStart(3, '0')}`,
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'default',
      itemId,
      pieceType,
      lessonId: 'lesson-f01-palabras',
      phase: 'review',
      exerciseType: exType,
      cueKind: exType === 'P2' ? 'audio' : exType === 'P6' ? 'jp_meaning' : exType === 'P4' ? 'kana' : 'meaning',
      expectedScript: exType === 'P6' ? 'spanish' : exType === 'P4' ? 'romaji' : 'kana',
      conversionOn: exType !== 'P6' && exType !== 'HW' && exType !== 'P4',
      at: new Date(atMs).toISOString(),
      rawGiven: correct ? 'ok' : 'bad',
      normalizedGiven: correct ? 'ok' : 'bad',
      expected: 'ok',
      correct,
      usedReveal: false,
      attemptNumber: idSeq,
      derivedRating: correct ? 'Good' : 'Again',
      confusedWithItemId: null,
      versionPolitica: CURRENT_POLICY_VERSION
    });
  };

  // Graduar ie::reading-meaning, ie::production e ie::handwriting para provocar colisión en Review
  add('ie', 'P6', true, t0);
  add('ie', 'P6', true, t0 + 15 * 60_000);
  add('ie', 'P1', true, t0 + 20 * 60_000);
  add('ie', 'P1', true, t0 + 35 * 60_000);
  add('ie', 'HW', true, t0 + 40 * 60_000);
  add('ie', 'HW', true, t0 + 55 * 60_000);

  // Añadir lapsos mixtos y escucha en otro ítem
  add('ai', 'P2', true, t0 + 86_400_000);
  add('ai', 'P2', true, t0 + 86_400_000 + 15 * 60_000);
  add('ai', 'P2', false, t0 + 3 * 86_400_000);
  add('ie', 'P1', false, t0 + 10 * 86_400_000);
  add('ie', 'P1', true, t0 + 10 * 86_400_000 + 15 * 60_000);
  add('ie', 'P1', true, t0 + 11 * 86_400_000);

  // Verificar burying productivo > receptivo en buildReviewQueueFromCards con 'a' (objetivos reading, listening y keyboard)
  add('a', 'P4', true, t0, 'kana');
  add('a', 'P4', true, t0 + 15 * 60_000, 'kana');
  add('a', 'P2', true, t0 + 20 * 60_000, 'kana');
  add('a', 'P2', true, t0 + 35 * 60_000, 'kana');
  add('a', 'P1', true, t0 + 40 * 60_000, 'kana');
  add('a', 'P1', true, t0 + 55 * 60_000, 'kana');

  const orderedEvents = [...events].sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
  const replayed = replayStudyEventsToState(events);
  let incremental = createEmptyReplayedState();
  for (const ev of orderedEvents) {
    incremental = applyStudyEventToState(incremental, ev);
  }

  assert.deepEqual(
    { ...incremental, session: { ...incremental.session, updatedAt: replayed.session.updatedAt } },
    replayed,
    'Paridad bit a bit entre replayStudyEventsToState y applyStudyEventToState en lote mixto con hermanos y lapsos'
  );

  // Verificar dispersión proactiva >= 2.5 d sin alterar dueIso crudo
  const ieSiblings = ['ie::handwriting', 'ie::production', 'ie::reading-meaning']
    .map((k) => replayed.fsrsCardsByItemModality[k]!)
    .filter(Boolean);
  assert.equal(ieSiblings.length, 3);
  const effectiveTimes = ieSiblings.map((c) => Date.parse(c.dueEffectiveAt ?? c.dueIso)).sort((a, b) => a - b);
  for (let i = 1; i < effectiveTimes.length; i++) {
    const gapDays = (effectiveTimes[i]! - effectiveTimes[i - 1]!) / 86_400_000;
    assert.ok(gapDays >= 2.49, `Los hermanos deben dispersarse >= 2.5 d (obtuvo ${gapDays.toFixed(2)} d)`);
  }

  // Verificar burying productivo > receptivo en buildReviewQueueFromCards cuando todas vencen el mismo día
  const queue = buildReviewQueueFromCards(
    replayed.session,
    replayed.fsrsCardsByItemModality,
    new Date(t0 + 60 * 86_400_000)
  );
  const aDue = queue.dueNow.filter((r) => r.item.id === 'a');
  assert.equal(aDue.length, 1, 'Máximo 1 modalidad de a debe entrar en dueNow por día');
  assert.equal(aDue[0]?.fsrsModality, 'production', 'production debe priorizarse sobre listening y kana-reading');

  // Verificar desbloqueo escalonado por modalidad
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'test-n5',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: { 'test-n5::reading-meaning': { stabilityDays: 5 } },
      stage: 'N5'
    }),
    false
  );
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'test-n5',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: { 'test-n5::reading-meaning': { stabilityDays: 14 } },
      stage: 'N5'
    }),
    true
  );
  // Umbrales declarativos en Fundamentos, fail-closed sin tarjeta previa de reconocimiento y no bloquea tarjetas ya iniciadas
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'a',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: { 'a::kana-reading': { stabilityDays: 0.4 } },
      stage: 'Fundamentos'
    }),
    false
  );
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'a',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: { 'a::kana-reading': { stabilityDays: 1 } },
      stage: 'Fundamentos'
    }),
    true
  );
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'solo-hw',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: {},
      stage: 'N5'
    }),
    false
  );
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'solo-prod',
      targetModality: 'production',
      fsrsCardsByItemModality: {},
      stage: 'Fundamentos'
    }),
    false
  );
  assert.equal(
    isDerivedModalityUnlockedForItem({
      itemId: 'started-hw',
      targetModality: 'handwriting',
      fsrsCardsByItemModality: {
        'started-hw::reading-meaning': { stabilityDays: 1 },
        'started-hw::handwriting': { stabilityDays: 2 }
      },
      stage: 'N5'
    }),
    true
  );
});

test('WAVE 1 A-03: freshSession no pre-presenta pasos y beginLessonPractice exige recorrer teaching', () => {
  const s0 = freshSession('2026-12-25T12:00:00.000Z');
  assert.equal(s0.presentations.length, 0);

  const guarded = beginLessonPractice(s0, '2026-12-25T12:00:05.000Z');
  assert.equal(guarded.phase, 'teaching');
  assert.equal(guarded.teachingStepIndex, 0);

  const s1 = advanceTeaching(s0, '2026-12-25T12:00:10.000Z');
  assert.equal(s1.presentations.length, 1);
  assert.equal(s1.teachingStepIndex, 1);
});

test('WAVE 1 A-04: isLessonMasteredFromIndex exige stabilityDays >= 7 además de 3 aciertos en 2 días', () => {
  const lesson = lessons.find((l) => l.id === 'lesson-f01-vocales') ?? lessons[0]!;
  const events: StudyLogEvent[] = [];
  for (const itemId of lesson.itemIds) {
    // 1 fallo inicial + 3 aciertos limpios (Hard) en 2 días distintos -> hitCount=3, distinctDays=2, stability < 7
    events.push({
      id: `att-w1-${itemId}-0`,
      kind: 'attempt',
      schemaVersion: 1,
      profileId: 'test',
      at: '2026-12-20T09:00:00.000Z',
      lessonId: lesson.id,
      itemId,
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'wrong',
      normalizedGiven: 'wrong',
      expected: itemId,
      correct: false,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Again',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 800,
      msEscritura: 300,
      pestañaOcultaDurante: false,
      versionPolitica: CURRENT_POLICY_VERSION,
      isSecondAttemptInCard: false
    } as StudyLogEvent);
    for (const [idx, day] of [
      [2, '2026-12-20T10:00:00.000Z'],
      [3, '2026-12-20T11:00:00.000Z'],
      [4, '2026-12-21T10:00:00.000Z']
    ] as const) {
      events.push({
        id: `att-w1-${itemId}-${idx}`,
        kind: 'attempt',
        schemaVersion: 1,
        profileId: 'test',
        at: day,
        lessonId: lesson.id,
        itemId,
        phase: 'practice',
        pieceType: 'kana',
        exerciseType: 'P4',
        cueKind: 'kana',
        expectedScript: 'romaji',
        conversionOn: false,
        rawGiven: itemId,
        normalizedGiven: itemId,
        expected: itemId,
        correct: true,
        usedReveal: false,
        attemptNumber: idx,
        derivedRating: 'Hard',
        confusedWithItemId: null,
        msHastaPrimeraTecla: 600,
        msEscritura: 300,
        pestañaOcultaDurante: false,
        versionPolitica: CURRENT_POLICY_VERSION,
        isSecondAttemptInCard: false
      } as StudyLogEvent);
    }
  }
  events.push({
    id: 'life-w1-complete',
    kind: 'session_lifecycle',
    schemaVersion: 1,
    profileId: 'test',
    action: 'complete',
    lessonId: lesson.id,
    cardsCompleted: lesson.itemIds.length * 3,
    totalCardsPlanned: lesson.itemIds.length * 3,
    at: '2026-12-21T12:00:00.000Z'
  });

  const replayed = replayStudyEventsToState(events);
  const maxStab = Math.max(
    ...lesson.itemIds.map((id) => replayed.fsrsCards[id]?.stabilityDays ?? 0)
  );
  assert.ok(maxStab < 7, `Se esperaba estabilidad < 7 con Hard y 1 día de separación, recibido ${maxStab}`);
  assert.equal(replayed.session.completedLessonIds.includes(lesson.id), false);
  assert.equal(replayed.session.currentLessonId, lesson.id);
});

test('WAVE 2 A-05: buildAdaptiveBatchDeck respeta maxTeachingChunkSize (5) y no filtra ítems no enseñados a consolidación', () => {
  const bigLesson = lessons.find((l) => l.itemIds.length >= 7);
  assert.ok(bigLesson, 'Debe existir al menos una lección con >= 7 ítems');
  const s = freshSession('2026-12-25T12:00:00.000Z');
  const deck = buildAdaptiveBatchDeck(s, bigLesson, [], {
    exposedItemIds: {},
    shuffleSeed: 42
  });
  const teachingIds = new Set(deck.filter((c) => c.phase === 'teaching').map((c) => c.item.id));
  assert.ok(
    teachingIds.size <= 5,
    `Se esperaban como máximo 5 ítems nuevos por tanda, encontrados ${teachingIds.size}`
  );
  const practiceIds = new Set(deck.filter((c) => c.phase === 'practice').map((c) => c.item.id));
  for (const id of practiceIds) {
    assert.ok(
      teachingIds.has(id),
      `Fuga i+1 en consolidación: ${id} entró a práctica sin haber sido enseñado en la tanda`
    );
  }
});

test('WAVE 2 A-07: practiceRound lee maxTasksPerRoundByBand y defaultMaxTasksPerRound sin TypeError', () => {
  const r = practiceRound(0, 15, 'F.01');
  assert.equal(r.size, 12);
  assert.equal(r.count, 2);
  const rn3 = practiceRound(0, 20, 'N3.01');
  assert.equal(rn3.size, 16);
});

