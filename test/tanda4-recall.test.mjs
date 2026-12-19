import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildExerciseForItem,
  ensureAllAcceptedMeaningsLoaded,
  evaluateExerciseResponse
} from '../src/learning/exercise-engine.ts';
import { ensureAllCatalogStagesLoaded, itemFor, lessons } from '../src/course/catalog.ts';

await Promise.all([ensureAllCatalogStagesLoaded(), ensureAllAcceptedMeaningsLoaded()]);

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

  // El prolongador ー no se ignora: omitirlo debe fallar con aviso explícito
  const missingChoon = evaluateExerciseResponse('コヒ', exKoohii);
  assert.equal(missingChoon.correct, false);
  assert.ok(missingChoon.orthographyCorrectionEs);
});

test('Política de audio anti-atajo y ortografía estricta de partículas (は/を/へ)', () => {
  const itemA = itemFor('a');
  assert.ok(itemA);

  const exP4 = buildExerciseForItem(itemA, { forceExerciseType: 'P4' });
  assert.equal(exP4.audioPolicy.allowAutoPlayOnShow, false);
  assert.equal(exP4.audioPolicy.allowManualAudioBeforeAnswer, false);
  assert.equal(exP4.audioPolicy.allowSpaceShortcutBeforeAnswer, false);
  assert.equal(exP4.audioPolicy.playFeedbackAudioAfterSubmit, true);

  const exP2 = buildExerciseForItem(itemA, { forceExerciseType: 'P2' });
  assert.equal(exP2.audioPolicy.allowAutoPlayOnShow, true);
  assert.equal(exP2.audioPolicy.allowManualAudioBeforeAnswer, true);
  assert.equal(exP2.audioPolicy.allowSpaceShortcutBeforeAnswer, true);

  const wa = itemFor('wa-particle');
  const wo = itemFor('wo-particle');
  const he = itemFor('he-particle');
  assert.ok(wa && wo && he);

  const exWa = buildExerciseForItem(wa, { forceExerciseType: 'P1' });
  assert.equal(evaluateExerciseResponse('は', exWa).correct, true);
  const waWrong = evaluateExerciseResponse('わ', exWa);
  assert.equal(waWrong.correct, false);
  assert.ok(waWrong.orthographyCorrectionEs);

  const exWo = buildExerciseForItem(wo, { forceExerciseType: 'P1' });
  assert.equal(evaluateExerciseResponse('を', exWo).correct, true);
  const woWrong = evaluateExerciseResponse('お', exWo);
  assert.equal(woWrong.correct, false);
  assert.ok(woWrong.orthographyCorrectionEs);

  const exHe = buildExerciseForItem(he, { forceExerciseType: 'P1' });
  assert.equal(evaluateExerciseResponse('へ', exHe).correct, true);
  const heWrong = evaluateExerciseResponse('え', exHe);
  assert.equal(heWrong.correct, false);
  assert.ok(heWrong.orthographyCorrectionEs);
});
