import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExerciseForItem,
  evaluateExerciseResponse
} from '../src/learning/exercise-engine.ts';
import { itemFor, lessons } from '../src/course/catalog.ts';

test('Cero ejercicios de copia: la pista nunca coincide con ninguna respuesta aceptada', () => {
  for (const lesson of lessons) {
    for (const itemId of lesson.itemIds) {
      const item = itemFor(itemId);
      assert.ok(item, `Debe existir ítem ${itemId}`);

      for (const slot of [1, 2]) {
        const ex = buildExerciseForItem(item, { exerciseSlotNumber: slot });
        const cueNorm = ex.cuePrimaryText.trim().toLowerCase();
        for (const ans of ex.acceptedAnswers) {
          assert.notEqual(
            cueNorm,
            ans.trim().toLowerCase(),
            `Copia detectada en ${item.id} (${ex.exerciseType}): pista="${cueNorm}" == respuesta="${ans}"`
          );
        }
      }
    }
  }
});

test('Evaluador acepta variantes romaji (shi/si, chi/ti, tsu/tu) y kana equivalentes', () => {
  const shi = itemFor('hira-shi');
  assert.ok(shi);
  const exShi = buildExerciseForItem(shi, { preferredType: 'P1' });
  assert.equal(evaluateExerciseResponse('shi', exShi).correct, true);
  assert.equal(evaluateExerciseResponse('si', exShi).correct, true);

  const koohii = itemFor('kata-word-koohii');
  assert.ok(koohii);
  const exKoohii = buildExerciseForItem(koohii, { preferredType: 'P1' });
  assert.equal(evaluateExerciseResponse('コーヒー', exKoohii).correct, true);
  assert.equal(evaluateExerciseResponse('こーひー', exKoohii).correct, true);
});
