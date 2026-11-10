import test from 'node:test';
import assert from 'node:assert/strict';
import { items } from '../course/catalog';
import {
  computeAreaConfidenceSummaries,
  formatLocationWithinLevel,
  getLevelHonestStatus,
  sampleOfficialSpanishGlossWords
} from '../course/frequency-coverage';
import { lessons } from '../course/catalog';
import {
  applyExerciseInputConversion,
  buildExerciseForItem,
  chooseExerciseType,
  classifyPieceType,
  doesCueContainAnswer,
  evaluateExerciseResponse,
  type ExerciseType
} from './exercise-engine';
import {
  appendStudyEvent,
  CURRENT_POLICY_VERSION,
  deriveDeterministicRating,
  deriveVersionedAttemptRating,
  detectConfusedItem,
  detectWeakPoints,
  importStudyLogFromJson,
  latencyBucketKey,
  replayStudyEventsToState,
  requeueCardAfterAgain,
  sanitizeAttemptLatencies,
  serializeStudyLogToJson,
  STUDY_LOG_SCHEMA_VERSION,
  type StudyLogEvent
} from './study-event-log';

test('PARTE 1.1 & 4.1: anti-copy invariant — for every catalog item (3,942 items across Lotes 1–7) and every generated exercise in practice and review, the cue never equals or contains the accepted answer', () => {
  assert.equal(items.length, 3942, 'El catálogo activo debe tener exactamente 3942 ítems tras Lotes 1–7');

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
          ? ['P3', 'P1']
          : pieceType === 'frase'
            ? ['P5', 'P1']
            : ['P1', 'P2', 'P5'];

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
      assert.ok(['P3', 'P1'].includes(first));
      assert.ok(['P3', 'P1'].includes(second));
    } else if (pieceType === 'kana') {
      assert.ok(['P4', 'P2'].includes(first));
      assert.ok(['P4', 'P2'].includes(second));
    } else if (pieceType === 'frase') {
      assert.ok(['P5', 'P1'].includes(first));
      assert.ok(['P5', 'P1'].includes(second));
    } else {
      assert.ok(['P1', 'P2'].includes(first));
      assert.ok(['P1', 'P2'].includes(second));
    }
  }

  // Si no hay audio disponible en una palabra, P2 no se ofrece y cae a P1
  const wordItem = items.find((it) => it.id === 'ai')!;
  assert.equal(
    chooseExerciseType(wordItem, 2, { audioAvailable: false }),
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
  assert.equal(deriveDeterministicRating(true, true), 'Hard');
  assert.equal(deriveDeterministicRating(true, false, true), 'Hard');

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
  assert.equal(stateReplayed.fsrsCards['ie']?.lastRating, 'Hard');
  assert.equal(stateReplayed.fsrsCards['ie']?.reps, 2);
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
  assert.equal(formatLocationWithinLevel(lessons[0]!), 'Fundamentos · Paso 1 de 50');

  const n4Status = getLevelHonestStatus('N4', 0);
  assert.equal(n4Status.isInitialContent, false);
  assert.equal(n4Status.labelEs, '0/86 pasos · 581 ítems');

  const n3Status = getLevelHonestStatus('N3', 0);
  assert.equal(n3Status.isInitialContent, false);
  assert.equal(n3Status.labelEs, '0/78 pasos · 533 ítems');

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

