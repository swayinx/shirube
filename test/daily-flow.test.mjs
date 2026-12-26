import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateDailyWritingGate,
  hasCompletedIndependentHandwriting,
  isHandwritingMandatoryForCard,
  resolveGrammarBridgeCtaLabel,
  shouldShowComparisonSpec
} from '../src/learning/daily-flow-policy.ts';
import { buildAdaptiveBatchDeck } from '../src/learning/study-event-log.ts';
import { ensureAllCatalogStagesLoaded, itemFor, lessons } from '../src/course/catalog.ts';
import { freshSession } from '../src/course/session.ts';

await ensureAllCatalogStagesLoaded();

test('Política diaria: no bloquea fichas normales de teclado', () => {
  const session = freshSession();
  const item = itemFor('a');
  assert.ok(item);
  assert.equal(isHandwritingMandatoryForCard(item, lessons[0]), false);
  const gate = evaluateDailyWritingGate({ item, lesson: lessons[0], session });
  assert.equal(gate.blocked, false);
  assert.equal(gate.reasonEs, null);
});

test('Política diaria: bloquea teclado si trazo es obligatorio y desbloquea al completar HW limpio', () => {
  const session = freshSession();
  const baseItem = itemFor('a');
  assert.ok(baseItem);
  const mandatoryItem = { ...baseItem, mandatoryHandwriting: true };

  // Sin trazo previo -> bloqueado con sugerencia al apartado de Trazos
  const gateBefore = evaluateDailyWritingGate({
    item: mandatoryItem,
    lesson: lessons[0],
    session
  });
  assert.equal(gateBefore.blocked, true);
  assert.ok(gateBefore.reasonEs?.includes('Trazos'));

  // Intento asistido no desbloquea
  const sessionAssisted = {
    ...session,
    attempts: [
      {
        id: 'hw-assisted',
        at: '2026-12-26T00:00:00.000Z',
        itemId: baseItem.id,
        lessonId: lessons[0].id,
        modality: 'handwriting',
        correct: true,
        assisted: true,
        correction: false
      }
    ]
  };
  assert.equal(hasCompletedIndependentHandwriting(baseItem.id, sessionAssisted), false);
  assert.equal(
    evaluateDailyWritingGate({ item: mandatoryItem, lesson: lessons[0], session: sessionAssisted }).blocked,
    true
  );

  // Intento independiente limpio -> desbloquea teclado
  const sessionClean = {
    ...session,
    attempts: [
      {
        id: 'hw-clean',
        at: '2026-12-26T00:05:00.000Z',
        itemId: baseItem.id,
        lessonId: lessons[0].id,
        modality: 'handwriting',
        correct: true,
        assisted: false,
        correction: false
      }
    ]
  };
  assert.equal(hasCompletedIndependentHandwriting(baseItem.id, sessionClean), true);
  assert.equal(
    evaluateDailyWritingGate({ item: mandatoryItem, lesson: lessons[0], session: sessionClean }).blocked,
    false
  );
});

test('Política diaria: resolveGrammarBridgeCtaLabel y shouldShowComparisonSpec evitan ruido', () => {
  assert.equal(resolveGrammarBridgeCtaLabel('へ'), 'Empezar con へ');
  assert.equal(resolveGrammarBridgeCtaLabel('は'), 'Empezar con は');
  assert.equal(resolveGrammarBridgeCtaLabel(''), 'Empezar');
  assert.equal(resolveGrammarBridgeCtaLabel(undefined), 'Empezar');

  assert.equal(
    shouldShowComparisonSpec({ left: { jp: '国' }, right: { jp: '国' } }),
    false
  );
  assert.equal(
    shouldShowComparisonSpec({ left: { jp: 'あ' }, right: { jp: 'お' } }),
    true
  );
  assert.equal(shouldShowComparisonSpec(null), false);
});

test('Tanda diaria (!hasTeaching): respeta el tope de 12 fichas en Fundamentos', () => {
  const session = freshSession();
  const lesson = lessons[0];
  assert.ok(lesson);
  const exposedItemIds = Object.fromEntries(lesson.itemIds.map((id) => [id, true]));
  const deck = buildAdaptiveBatchDeck(session, lesson, [], {
    exposedItemIds,
    shuffleSeed: 7
  });
  assert.ok(deck.length <= 12, `Se esperaba <= 12 fichas y se obtuvo ${deck.length}`);
  assert.ok(deck.length > 0, 'La tanda diaria no debe quedar vacía');
});
