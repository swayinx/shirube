import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAdaptiveBatchDeck,
  deriveVersionedAttemptRating,
  replayStudyEventsToState,
  requeueCardAfterAgain
} from '../src/learning/study-event-log.ts';
import { itemFor, lessons } from '../src/course/catalog.ts';
import { buildReviewQueue } from '../src/course/reviews.ts';
import { freshSession } from '../src/course/session.ts';

test('Flujo de estudio: tanda adaptativa, FSRS y reencolado Again', () => {
  const session = freshSession();
  const firstLesson = lessons[0];
  assert.ok(firstLesson, 'Debe existir la primera lección');

  const deck = buildAdaptiveBatchDeck(session, firstLesson, [], { shuffleSeed: 42 });
  // Para una lección nueva de 5 vocales: 5 teaching + 5 practice R1 + 5 practice R2 = 15 fichas
  assert.equal(deck.length, 15, 'La tanda adaptativa completa contiene todas las fichas del paso sin truncar');

  const teachingCards = deck.filter((c) => c.phase === 'teaching');
  assert.equal(teachingCards.length, 5, 'Deben existir 5 tarjetas de primera exposición');
  assert.deepEqual(
    teachingCards.map((c) => c.item.id),
    ['a', 'i', 'u', 'e', 'o'],
    'La fase teaching mantiene estrictamente el orden canónico Gojūon (a -> i -> u -> e -> o)'
  );

  const practiceCards = deck.filter((c) => c.phase === 'practice');
  assert.equal(practiceCards.length, 10, 'Deben existir 10 tarjetas de práctica (2 rondas completas de 5)');

  // Comprobar que en la práctica NO se sigue el orden canónico ni su inverso (anti-inercia)
  const round1 = practiceCards.slice(0, 5).map((c) => c.item.id);
  assert.notDeepEqual(round1, ['a', 'i', 'u', 'e', 'o'], 'La práctica no debe seguir el orden canónico');
  assert.notDeepEqual(round1, ['o', 'e', 'u', 'i', 'a'], 'La práctica no debe seguir el orden inverso');
  assert.notEqual(round1[0], 'o', 'La primera tarjeta de práctica no debe repetir el último ítem de teaching');

  // Reencolar tras fallo Again entre +3 y +5 posiciones, máximo 1 vez
  const requeued = requeueCardAfterAgain(deck, 5, 3, 5);
  assert.equal(requeued.length, 16);
  const retryIdx = requeued.findIndex((c) => (c.requeuedCount ?? 0) >= 1);
  assert.ok(retryIdx >= 8 && retryIdx <= 11, 'La ficha reencolada se inserta entre +3 y +5 posiciones');
  const requeuedAgain = requeueCardAfterAgain(requeued, retryIdx, 3, 5);
  assert.equal(requeuedAgain.length, 16, 'Una misma ficha no se reencola más de 1 vez');
});

test('Cola FSRS incluye ítems de lecciones base y generadas sin duplicar vocales', () => {
  const events = [
    {
      id: 'ev-1',
      kind: 'exposure',
      at: '2026-11-08T10:00:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'a',
      stage: 'Fundamentos',
      pieceType: 'kana'
    },
    {
      id: 'ev-2',
      kind: 'attempt',
      at: '2026-11-08T10:01:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'a',
      stage: 'Fundamentos',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P1',
      cueShown: 'あ',
      expectedScripts: ['a'],
      givenText: 'a',
      correct: true,
      usedReveal: false,
      latencyMs: 950,
      derivedRating: 'Good',
      policyVersion: 2
    },
    {
      id: 'ev-3',
      kind: 'attempt',
      at: '2026-11-08T10:02:00.000Z',
      lessonId: 'lesson-f05-numeros-1-5',
      itemId: 'num-ichi',
      stage: 'Fundamentos',
      phase: 'practice',
      pieceType: 'palabra',
      exerciseType: 'P1',
      cueShown: 'uno (número 1)',
      expectedScripts: ['いち', '一'],
      givenText: 'いち',
      correct: false,
      usedReveal: false,
      latencyMs: 2100,
      derivedRating: 'Again',
      policyVersion: 2
    }
  ];

  const state = replayStudyEventsToState(events);
  assert.ok(state.fsrsCards['a'], 'Existe tarjeta FSRS para vocal a');
  assert.ok(state.fsrsCards['num-ichi'], 'Existe tarjeta FSRS para ítem generado num-ichi');

  const queue = buildReviewQueue(state.session);
  const dueIds = queue.dueNow.map((r) => r.item.id);
  assert.ok(
    dueIds.includes('num-ichi'),
    'El ítem generado fallado num-ichi aparece en la cola FSRS dueNow'
  );
  assert.ok(itemFor('num-ichi'), 'itemFor resuelve ítems generados');
});

test('VITE_SHIRUBE_DEFAULT_PROFILE y VITE_SHIRUBE_SYNC_ENDPOINT: resolución coherente y sincronización opcional sin errores', async () => {
  const { resolveDefaultProfileId } = await import('../src/learning/profile-store.ts');
  const {
    resolveConfiguredSyncEndpoint,
    synchronizeProfileEvents
  } = await import('../src/learning/study-sync.ts');

  // 1. Por defecto usa "perfil-principal" según src/learning/profile-contract.json
  assert.equal(resolveDefaultProfileId(''), 'perfil-principal');
  assert.equal(resolveDefaultProfileId('default'), 'perfil-principal');
  assert.equal(resolveDefaultProfileId('perfil-2'), 'perfil-2');

  // 2. VITE_SHIRUBE_SYNC_ENDPOINT vacío devuelve null (modo local sin errores)
  assert.equal(resolveConfiguredSyncEndpoint(''), null);
  assert.equal(resolveConfiguredSyncEndpoint('/api/v1/events'), '/api/v1/events');

  const localRes = await synchronizeProfileEvents({
    profileId: 'perfil-principal',
    endpointOverride: ''
  });
  assert.equal(localRes.mode, 'local-only');
  assert.equal(localRes.endpoint, null);

  // 3. Con endpoint HTTP funcional (/api/v1/events) sincroniza deltas sin errores
  const remoteRes = await synchronizeProfileEvents({
    profileId: 'perfil-principal',
    endpointOverride: '/api/v1/events',
    fetcher: async () =>
      new Response(
        JSON.stringify({
          format: 'shirube-append-log',
          schemaVersion: 1,
          exportedAt: '2026-11-08T12:00:00.000Z',
          profileId: 'perfil-principal',
          eventsCount: 0,
          events: []
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      )
  });
  assert.equal(remoteRes.mode, 'synced');
  assert.equal(remoteRes.endpoint, '/api/v1/events');

  // 4. Si el endpoint falla o no está disponible, cae a offline-fallback sin lanzar excepción
  const offlineRes = await synchronizeProfileEvents({
    profileId: 'perfil-principal',
    endpointOverride: '/api/v1/events',
    fetcher: async () => {
      throw new Error('Network unreachable');
    }
  });
  assert.equal(offlineRes.mode, 'offline-fallback');
});

test('evaluateBlockAssurance y buildContinuationRoundCards soportan bucle continuo hasta asegurar bloque', async () => {
  const { evaluateBlockAssurance, buildContinuationRoundCards } = await import(
    '../src/learning/study-event-log.ts'
  );
  const firstLesson = lessons[0];
  assert.ok(firstLesson);

  // Intentos parciales: solo 2 ítems con aciertos
  const partialAttempts = [
    { itemId: 'a', correct: true, assisted: false, correction: false },
    { itemId: 'a', correct: true, assisted: false, correction: false },
    { itemId: 'i', correct: true, assisted: false, correction: false },
    { itemId: 'u', correct: false, assisted: false, correction: false }
  ];

  const assurancePartial = evaluateBlockAssurance(partialAttempts, firstLesson.itemIds);
  assert.equal(assurancePartial.isBlockAssured, false);
  assert.equal(assurancePartial.assuredCount, 1); // solo 'a' tiene >= 2 aciertos limpios y último OK
  assert.ok(assurancePartial.pendingItemIds.includes('i'));
  assert.ok(assurancePartial.pendingItemIds.includes('u'));
  assert.ok(assurancePartial.pendingItemIds.includes('e'));
  assert.ok(assurancePartial.pendingItemIds.includes('o'));

  // Construir ronda de continuación con las piezas pendientes
  const contRound = buildContinuationRoundCards(
    firstLesson,
    assurancePartial.pendingItemIds,
    'a',
    () => 0.5,
    3
  );
  assert.ok(contRound.length >= 4, 'La ronda de continuación mantiene al menos 4 fichas');
  assert.notEqual(contRound[0]?.item.id, 'a', 'No colisiona con el último ítem jugado');

  // Intentos completos: todas las 5 vocales aseguradas
  const fullAttempts = [
    ...partialAttempts,
    { itemId: 'i', correct: true, assisted: false, correction: false },
    { itemId: 'u', correct: true, assisted: false, correction: false },
    { itemId: 'u', correct: true, assisted: false, correction: false },
    { itemId: 'e', correct: true, assisted: false, correction: false },
    { itemId: 'e', correct: true, assisted: false, correction: false },
    { itemId: 'o', correct: true, assisted: false, correction: false },
    { itemId: 'o', correct: true, assisted: false, correction: false }
  ];

  const assuranceFull = evaluateBlockAssurance(fullAttempts, firstLesson.itemIds);
  assert.equal(assuranceFull.isBlockAssured, true);
  assert.equal(assuranceFull.assuredCount, 5);
  assert.equal(assuranceFull.pendingItemIds.length, 0);
});

test('Al pulsar Salir (exit_midway), si el bloque cumplió los requisitos se consolida y avanza paso', () => {
  const exitMidwayEvents = [
    {
      id: 'att-m1',
      kind: 'attempt',
      at: '2026-11-10T10:01:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'a',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'att-m2',
      kind: 'attempt',
      at: '2026-11-10T10:02:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'i',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'i',
      normalizedGiven: 'i',
      expected: 'i',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'att-m3',
      kind: 'attempt',
      at: '2026-11-10T10:03:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'u',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'u',
      normalizedGiven: 'u',
      expected: 'u',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'att-m4',
      kind: 'attempt',
      at: '2026-11-10T10:04:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'e',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'e',
      normalizedGiven: 'e',
      expected: 'e',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'life-exit',
      kind: 'session_lifecycle',
      at: '2026-11-10T10:05:00.000Z',
      action: 'exit_midway',
      lessonId: 'lesson-f01-vocales',
      cardsCompleted: 4,
      totalCardsPlanned: 15
    }
  ];

  const state = replayStudyEventsToState(exitMidwayEvents);
  assert.equal(
    state.session.completedLessonIds.includes('lesson-f01-vocales'),
    true,
    'Al alcanzar >= 80% y pulsar Salir (exit_midway), el paso queda consolidado'
  );
  assert.equal(state.session.currentLessonId, 'lesson-f01-palabras');
});

test('Consolidación de paso: no salta al siguiente paso con <80% de ítems recordados y sí consolida al alcanzar >=80%', () => {
  const partialEvents = [
    {
      id: 'att-1',
      kind: 'attempt',
      at: '2026-11-09T10:01:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'a',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'a',
      normalizedGiven: 'a',
      expected: 'a',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'att-2',
      kind: 'attempt',
      at: '2026-11-09T10:02:00.000Z',
      lessonId: 'lesson-f01-vocales',
      itemId: 'i',
      phase: 'practice',
      pieceType: 'kana',
      exerciseType: 'P4',
      cueKind: 'kana_char',
      expectedScript: 'romaji',
      conversionOn: false,
      rawGiven: 'i',
      normalizedGiven: 'i',
      expected: 'i',
      correct: true,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Good',
      confusedWithItemId: null,
      msHastaPrimeraTecla: 400,
      msEscritura: 200,
      pestañaOcultaDurante: false,
      versionPolitica: 2,
      isSecondAttemptInCard: false
    },
    {
      id: 'life-1',
      kind: 'session_lifecycle',
      at: '2026-11-09T10:03:00.000Z',
      action: 'complete',
      lessonId: 'lesson-f01-vocales',
      cardsCompleted: 8,
      totalCardsPlanned: 8
    }
  ];

  const partialState = replayStudyEventsToState(partialEvents);
  assert.equal(
    partialState.session.completedLessonIds.includes('lesson-f01-vocales'),
    false,
    'Con solo 2 de 5 ítems recordados no debe dar por completado el paso ni saltar los ítems pendientes'
  );
  assert.equal(partialState.session.currentLessonId, 'lesson-f01-vocales');

  const fullEvents = [
    ...partialEvents,
    {
      ...partialEvents[0],
      id: 'att-3',
      at: '2026-11-09T10:04:00.000Z',
      itemId: 'u',
      rawGiven: 'u',
      normalizedGiven: 'u',
      expected: 'u'
    },
    {
      ...partialEvents[0],
      id: 'att-4',
      at: '2026-11-09T10:05:00.000Z',
      itemId: 'e',
      rawGiven: 'e',
      normalizedGiven: 'e',
      expected: 'e'
    },
    {
      id: 'life-2',
      kind: 'session_lifecycle',
      at: '2026-11-09T10:06:00.000Z',
      action: 'complete',
      lessonId: 'lesson-f01-vocales',
      cardsCompleted: 8,
      totalCardsPlanned: 8
    }
  ];

  const fullState = replayStudyEventsToState(fullEvents);
  assert.equal(
    fullState.session.completedLessonIds.includes('lesson-f01-vocales'),
    true,
    'Al alcanzar >=80% (4 de 5 ítems con recuerdo independiente) consolida el paso'
  );
  assert.equal(fullState.session.currentLessonId, 'lesson-f01-palabras');
});


