import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import {
  ensureAllCatalogStagesLoaded,
  itemFor,
  lessonFor
} from './catalog';
import {
  enforceDeckPrerequisiteInvariants,
  evaluateItemKnowledgeGate,
  getItemComponentPrerequisiteIds,
  getLessonOrderIndex,
  getPrimaryLessonForItem,
  isItemEligibleForReviewInLesson,
  validatePrerequisiteDag
} from './prerequisite-graph';
import { freshSession } from './session';
import {
  appendStudyEvent,
  applyStudyEventToState,
  buildAdaptiveBatchDeck,
  countActiveStudyEvents,
  detectConfusedItem,
  evaluateBlockAssurance,
  replayStudyEventsToState,
  resetProfileProgress,
  STUDY_LOG_SCHEMA_VERSION,
  type StudyLogEvent,
  type WeakPointEntry
} from '../learning/study-event-log';
import { classifyPieceType } from '../learning/exercise-engine';
import {
  resetProfileSyncState,
  synchronizeProfileEvents
} from '../learning/study-sync';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

function setupIsolatedEnv() {
  const prevIdb = globalThis.indexedDB;
  const prevIdbKeyRange = globalThis.IDBKeyRange;
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;

  (globalThis as unknown as { indexedDB: IDBFactory }).indexedDB = new IDBFactory();
  (globalThis as unknown as { IDBKeyRange: typeof IDBKeyRange }).IDBKeyRange = IDBKeyRange;
  (globalThis as unknown as { localStorage: Storage }).localStorage = createMemoryStorage();

  return () => {
    (globalThis as unknown as { indexedDB: IDBFactory | undefined }).indexedDB = prevIdb;
    (globalThis as unknown as { IDBKeyRange: typeof IDBKeyRange | undefined }).IDBKeyRange =
      prevIdbKeyRange;
    (globalThis as unknown as { localStorage: Storage | undefined }).localStorage = prevStorage;
  };
}

test('DAG de prerrequisitos: 0 ciclos, 0 referencias faltantes y 0 aristas hacia adelante', async () => {
  await ensureAllCatalogStagesLoaded();
  const report = validatePrerequisiteDag();
  assert.deepEqual(report.missingPrerequisites, []);
  assert.deepEqual(report.cycles, []);
  assert.deepEqual(report.forwardEdges, []);
  assert.equal(report.valid, true);
});

test('Grafo de componentes: koko depende de ko, ao depende de a y o, eki depende de e y ki', () => {
  const kokoPrereqs = getItemComponentPrerequisiteIds('koko');
  assert.ok(kokoPrereqs.includes('ko'), `Esperaba 'ko' en prereqs de koko, obtuvo: ${kokoPrereqs.join(', ')}`);

  const aoPrereqs = getItemComponentPrerequisiteIds('ao');
  assert.ok(aoPrereqs.includes('a'), `Esperaba 'a' en prereqs de ao, obtuvo: ${aoPrereqs.join(', ')}`);
  assert.ok(aoPrereqs.includes('o'), `Esperaba 'o' en prereqs de ao, obtuvo: ${aoPrereqs.join(', ')}`);

  const ekiPrereqs = getItemComponentPrerequisiteIds('eki');
  assert.ok(ekiPrereqs.includes('e'), `Esperaba 'e' en prereqs de eki, obtuvo: ${ekiPrereqs.join(', ')}`);
  assert.ok(ekiPrereqs.includes('ki'), `Esperaba 'ki' en prereqs de eki, obtuvo: ${ekiPrereqs.join(', ')}`);

  const kokoLesson = getPrimaryLessonForItem('koko');
  const vocalesLesson = lessonFor('lesson-f01-vocales');
  assert.ok(kokoLesson && vocalesLesson);
  assert.ok(
    getLessonOrderIndex(kokoLesson.id) > getLessonOrderIndex(vocalesLesson.id),
    'koko debe pertenecer a una lección estrictamente posterior a lesson-f01-vocales'
  );
});

test('Regresión exacta: tras reiniciar progreso y resincronizar eventos antiguos de koko desde D1, Paso 1 jamás muestra koko', async () => {
  const restore = setupIsolatedEnv();
  const profileId = 'profile-koko-reset-regression';
  const endpoint = '/api/v1/events';

  try {
    // Simular servidor D1 inmutable que conserva el historial previo de koko (Paso 4)
    const oldKokoEvents: Array<{
      id: string;
      type: 'attempt' | 'presentation' | 'completion';
      occurredAt: string;
      payload: StudyLogEvent;
      cursor: number;
    }> = [
      {
        id: 'evt-old-exp-koko',
        type: 'presentation',
        occurredAt: '2026-12-20T10:00:00.000Z',
        cursor: 1,
        payload: {
          id: 'evt-old-exp-koko',
          kind: 'exposure',
          schemaVersion: STUDY_LOG_SCHEMA_VERSION,
          profileId,
          itemId: 'koko',
          pieceType: 'palabra',
          lessonId: 'lesson-f02-palabras-k',
          phase: 'teaching',
          at: '2026-12-20T10:00:00.000Z'
        }
      },
      {
        id: 'evt-old-att-koko-1',
        type: 'attempt',
        occurredAt: '2026-12-20T10:01:00.000Z',
        cursor: 2,
        payload: {
          id: 'evt-old-att-koko-1',
          kind: 'attempt',
          schemaVersion: STUDY_LOG_SCHEMA_VERSION,
          profileId,
          itemId: 'koko',
          pieceType: 'palabra',
          lessonId: 'lesson-f02-palabras-k',
          phase: 'practice',
          exerciseType: 'P1',
          cueKind: 'meaning',
          expectedScript: 'kana',
          conversionOn: true,
          rawGiven: 'ここ',
          normalizedGiven: 'あき',
          expected: 'ここ',
          correct: false,
          usedReveal: false,
          attemptNumber: 1,
          derivedRating: 'Again',
          confusedWithItemId: null,
          at: '2026-12-20T10:01:00.000Z'
        }
      }
    ];

    const seenIds = new Set(oldKokoEvents.map((e) => e.id));
    let nextCursor = oldKokoEvents.length;

    const fetcher: typeof fetch = async (_input, init) => {
      const method = (init?.method ?? 'GET').toUpperCase();
      if (method === 'GET') {
        return new Response(
          JSON.stringify({
            version: 1,
            events: oldKokoEvents,
            nextCursor,
            hasMore: false
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      if (method === 'POST') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          events?: Array<{
            id: string;
            type: 'attempt' | 'presentation' | 'completion';
            occurredAt: string;
            payload: StudyLogEvent;
          }>;
        };
        for (const ev of parsed.events ?? []) {
          if (!seenIds.has(ev.id)) {
            seenIds.add(ev.id);
            nextCursor += 1;
            oldKokoEvents.push({ ...ev, cursor: nextCursor });
          }
        }
        return new Response(JSON.stringify({ version: 1, accepted: parsed.events?.length ?? 0 }), {
          status: 200,
          headers: { 'content-type': 'application/json' }
        });
      }
      return new Response('Method Not Allowed', { status: 405 });
    };

    // Cargar progreso viejo primero en local
    for (const row of oldKokoEvents) {
      await appendStudyEvent(row.payload);
    }

    // Reiniciar con tombstone append-only + limpieza de cursor sync
    resetProfileSyncState(profileId, endpoint);
    const afterResetLocal = await resetProfileProgress(profileId, {
      recordTombstone: true,
      now: '2026-12-26T11:00:00.000Z'
    });
    assert.equal(afterResetLocal.length, 1);
    assert.equal(countActiveStudyEvents(afterResetLocal), 0);

    // Sincronizar contra D1 que todavía devuelve los eventos antiguos de koko
    const syncRes = await synchronizeProfileEvents({
      profileId,
      endpointOverride: endpoint,
      fetcher
    });
    assert.equal(syncRes.mode, 'synced');
    assert.equal(countActiveStudyEvents(syncRes.events), 0);

    const replayed = replayStudyEventsToState(syncRes.events);
    assert.equal(replayed.session.attempts.length, 0);
    assert.equal(Object.keys(replayed.exposedItemIds).length, 0);
    assert.equal(Object.keys(replayed.fsrsCards).length, 0);
    assert.equal(replayed.weakPoints.length, 0);
    assert.equal(replayed.session.currentLessonId, 'lesson-f01-vocales');

    // Construir mazo de Paso 1 y verificar que solo contiene las 5 vocales y arranca con teaching
    const vocalesLesson = lessonFor('lesson-f01-vocales')!;
    const deck = buildAdaptiveBatchDeck(replayed.session, vocalesLesson, replayed.weakPoints, {
      exposedItemIds: replayed.exposedItemIds,
      fsrsCardsByItemModality: replayed.fsrsCardsByItemModality,
      shuffleSeed: 42
    });
    assert.ok(deck.length > 0);
    assert.equal(deck[0]!.phase, 'teaching');
    assert.ok(
      deck.every((card) => vocalesLesson.itemIds.includes(card.item.id)),
      `El mazo de Paso 1 contiene ítems externos: ${deck.map((c) => c.item.id).join(', ')}`
    );
    assert.ok(!deck.some((card) => card.item.id === 'koko'));

    // Además verificar applyStudyEventToState con action: 'reset'
    const stateBeforeReset = replayStudyEventsToState(oldKokoEvents.slice(0, 2).map((r) => r.payload));
    const resetEvent = afterResetLocal[0]!;
    const stateAfterApply = applyStudyEventToState(stateBeforeReset, resetEvent);
    assert.equal(stateAfterApply.session.attempts.length, 0);
    assert.equal(Object.keys(stateAfterApply.exposedItemIds).length, 0);
    assert.equal(stateAfterApply.session.currentLessonId, 'lesson-f01-vocales');
  } finally {
    restore();
  }
});

test('Defensa en profundidad sin reset: aunque existan intentos/puntos débiles/repasos de koko, Paso 1 jamás lo incluye', () => {
  const vocalesLesson = lessonFor('lesson-f01-vocales')!;
  const kokoItem = itemFor('koko')!;
  const aItem = itemFor('a')!;

  const events: StudyLogEvent[] = [
    {
      id: 'exp-koko-deep',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'deep-def',
      itemId: 'koko',
      pieceType: 'palabra',
      lessonId: 'lesson-f02-palabras-k',
      phase: 'teaching',
      at: '2026-12-20T08:00:00.000Z'
    },
    {
      id: 'att-koko-1',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'deep-def',
      itemId: 'koko',
      pieceType: 'palabra',
      lessonId: 'lesson-f02-palabras-k',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      rawGiven: 'あき',
      normalizedGiven: 'あき',
      expected: 'ここ',
      correct: false,
      usedReveal: false,
      attemptNumber: 1,
      derivedRating: 'Again',
      confusedWithItemId: null,
      at: '2026-12-20T08:01:00.000Z'
    },
    {
      id: 'att-koko-2',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'deep-def',
      itemId: 'koko',
      pieceType: 'palabra',
      lessonId: 'lesson-f02-palabras-k',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      rawGiven: 'あき',
      normalizedGiven: 'あき',
      expected: 'ここ',
      correct: false,
      usedReveal: false,
      attemptNumber: 2,
      derivedRating: 'Again',
      confusedWithItemId: null,
      at: '2026-12-20T08:02:00.000Z'
    },
    {
      id: 'att-koko-3',
      kind: 'attempt',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId: 'deep-def',
      itemId: 'koko',
      pieceType: 'palabra',
      lessonId: 'lesson-f02-palabras-k',
      phase: 'practice',
      exerciseType: 'P1',
      cueKind: 'meaning',
      expectedScript: 'kana',
      conversionOn: true,
      rawGiven: 'あき',
      normalizedGiven: 'あき',
      expected: 'ここ',
      correct: false,
      usedReveal: false,
      attemptNumber: 3,
      derivedRating: 'Again',
      confusedWithItemId: null,
      at: '2026-12-20T08:03:00.000Z'
    }
  ];

  const state = replayStudyEventsToState(events);
  // Además forzamos un weak point de 'a' que declara confusedWithItem = koko (no expuesto)
  const syntheticWeakPoint: WeakPointEntry = {
    itemId: 'a',
    item: aItem,
    stage: 'Fundamentos',
    themeTitleEs: 'Las cinco vocales en hiragana',
    lessonId: vocalesLesson.id,
    reasonKind: 'confusion',
    reasonLabelEs: 'confundes あ con ここ, 2 veces',
    confusedWithItemId: 'koko',
    confusedWithItem: kokoItem,
    contrastLinesEs: ['あ vs ここ'],
    againCountInWindow: 0,
    confusionCount: 2
  };

  const deck = buildAdaptiveBatchDeck(
    state.session,
    vocalesLesson,
    [...state.weakPoints, syntheticWeakPoint],
    {
      exposedItemIds: { a: true },
      fsrsCardsByItemModality: state.fsrsCardsByItemModality,
      shuffleSeed: 99
    }
  );

  assert.ok(
    !deck.some((c) => c.item.id === 'koko'),
    `koko se coló en Paso 1: ${deck.map((c) => `${c.phase}:${c.item.id}`).join(', ')}`
  );

  // Todo ítem de practice/review en cualquier mazo tiene exposición previa (o teaching anterior)
  const seen = new Set<string>(['a']);
  for (const card of deck) {
    if (card.phase === 'teaching') {
      seen.add(card.item.id);
    } else {
      assert.ok(
        seen.has(card.item.id),
        `La tarjeta ${card.phase}:${card.item.id} apareció sin teaching ni exposición previa`
      );
    }
  }
});

test('detectConfusedItem y evaluateItemKnowledgeGate bloquean ítems fuera del conocimiento del alumno', () => {
  const vocalesLesson = lessonFor('lesson-f01-vocales')!;
  const allowedIds = new Set<string>(vocalesLesson.itemIds);

  assert.equal(detectConfusedItem('a', 'ここ', allowedIds), null);
  assert.equal(detectConfusedItem('a', 'koko', allowedIds), null);
  assert.equal(detectConfusedItem('a', 'い', allowedIds), 'i');

  const emptySess = freshSession();
  assert.deepEqual(
    evaluateItemKnowledgeGate('koko', vocalesLesson, emptySess, new Set()),
    { eligible: false, reason: 'unexposed' }
  );
  assert.deepEqual(
    evaluateItemKnowledgeGate('koko', vocalesLesson, emptySess, new Set(['koko'])),
    { eligible: false, reason: 'future_lesson' }
  );

  // Component closure gate: aunque koko esté en exposedIds en su propia lección, falta 'ko'
  const f02b = lessonFor('lesson-f02-palabras-k')!;
  const compGate = evaluateItemKnowledgeGate('koko', f02b, emptySess, new Set(['koko']));
  assert.equal(compGate.eligible, false);
  assert.equal(compGate.reason, 'missing_component_prereq');
  assert.ok(compGate.missingIds?.includes('ko'));

  // Sanitizador fail-closed final
  const kokoItem = itemFor('koko')!;
  const aItem = itemFor('a')!;
  const sanitized = enforceDeckPrerequisiteInvariants(
    [
      { item: kokoItem, lessonId: f02b.id, phase: 'review' as const },
      { item: aItem, lessonId: vocalesLesson.id, phase: 'practice' as const },
      { item: aItem, lessonId: vocalesLesson.id, phase: 'teaching' as const },
      { item: aItem, lessonId: vocalesLesson.id, phase: 'practice' as const }
    ],
    vocalesLesson,
    emptySess,
    new Set()
  );
  assert.deepEqual(
    sanitized.map((c) => `${c.phase}:${c.item.id}`),
    ['teaching:a', 'practice:a']
  );

  assert.equal(
    isItemEligibleForReviewInLesson('koko', vocalesLesson, emptySess, new Set(['koko', 'ko'])),
    false
  );
});

test('evaluateBlockAssurance no bloquea ítems N5 el día 1 cuando modalidades derivadas aún no alcanzan estabilidad', async () => {
  await ensureAllCatalogStagesLoaded();
  const n5Lesson = lessonFor('lesson-n5-02-nominal')!;
  assert.ok(n5Lesson);
  const candidateItemId = 'kore';
  assert.equal(classifyPieceType(itemFor(candidateItemId)), 'palabra');

  // Simular día 1: solo reading-meaning con estabilidad baja (< 3d) -> P1/P2 bloqueadas
  const day1Cards: Record<string, { stabilityDays: number }> = {
    [`${candidateItemId}::reading-meaning`]: { stabilityDays: 1.5 }
  };
  const attempts = [1, 2, 3].map(() => ({
    itemId: candidateItemId,
    correct: true,
    assisted: false,
    correction: false,
    exerciseType: 'P6'
  }));
  const assurance = evaluateBlockAssurance(attempts, [candidateItemId], day1Cards);
  assert.equal(assurance.itemStats[candidateItemId]!.requiredModalities, 1);
  assert.equal(assurance.itemStats[candidateItemId]!.isAssured, true);
  assert.equal(assurance.isBlockAssured, true);
});

test('classifyPieceType no clasifica conceptos de Fundamentos con kanji como tipo kanji', async () => {
  await ensureAllCatalogStagesLoaded();
  const kagikakko = itemFor('fund-f11-kagikakko');
  assert.ok(kagikakko, 'Se esperaba fund-f11-kagikakko en el catálogo');
  assert.equal(classifyPieceType(kagikakko), 'palabra');

  const genkou = itemFor('fund-f19-genkouyoushi');
  if (genkou) {
    assert.equal(classifyPieceType(genkou), 'palabra');
  }

  // Kanji explícito en N5+ debe seguir clasificándose como 'kanji'
  const n5Kanji = itemFor('kanji-freq-001');
  if (n5Kanji) {
    assert.equal(classifyPieceType(n5Kanji), 'kanji');
  }
});

test('resetProfileProgress protege contra clock skew futuro asegurando que el tombstone quede después', async () => {
  const restore = setupIsolatedEnv();
  const profileId = 'profile-clock-skew-reset';
  try {
    const futureAt = new Date(Date.now() + 86_400_000 * 30).toISOString();
    const futureEvent: StudyLogEvent = {
      id: 'evt-future-clock-skew',
      kind: 'exposure',
      schemaVersion: STUDY_LOG_SCHEMA_VERSION,
      profileId,
      itemId: 'koko',
      pieceType: 'palabra',
      lessonId: 'lesson-f02-palabras-k',
      phase: 'teaching',
      at: futureAt
    };
    await appendStudyEvent(futureEvent);

    const resetEvents = await resetProfileProgress(profileId, { recordTombstone: true });
    assert.equal(resetEvents.length, 1);
    const resetEvent = resetEvents[0]!;
    assert.ok(
      Date.parse(resetEvent.at) > Date.parse(futureAt),
      `El tombstone (${resetEvent.at}) debe ser posterior al evento futuro (${futureAt})`
    );

    const replayed = replayStudyEventsToState([futureEvent, resetEvent]);
    assert.equal(Object.keys(replayed.exposedItemIds).length, 0);
    assert.equal(replayed.session.attempts.length, 0);
    assert.equal(countActiveStudyEvents([futureEvent, resetEvent]), 0);
  } finally {
    restore();
  }
});
