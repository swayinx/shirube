import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCardMachineState,
  decideEnterKeyAction,
  isImeCompositionEvent,
  studyCardReducer
} from '../src/learning/card-state-machine.ts';

const sampleEval = {
  correct: true,
  wasIndependentClean: true,
  expectedDisplay: 'あ',
  expectedIsJp: true,
  givenText: 'あ',
  givenIsJp: true,
  confusedItem: undefined
};

test('Máquina de estados: pregunta -> 1er Enter evalúa -> permanece en evaluated -> 2do Enter avanza', () => {
  let state = createInitialCardMachineState('0:0:card-a:practice', 'question');

  // Enter vacío queda bloqueado
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: '',
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 1000,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: false,
      evaluatedAt: state.evaluatedAt
    }),
    'block_empty'
  );
  state = studyCardReducer(state, { type: 'BLOCK_EMPTY_SUBMIT' });
  assert.equal(state.mode, 'question');
  assert.equal(state.emptySubmitHint, true);

  // Escribir respuesta limpia aviso vacío
  state = studyCardReducer(state, {
    type: 'SET_INPUT',
    rawInput: 'a',
    displayInput: 'あ'
  });
  assert.equal(state.emptySubmitHint, false);

  // 1er Enter con texto -> evalúa
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: state.rawInput,
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 1200,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: false,
      evaluatedAt: state.evaluatedAt
    }),
    'evaluate_question'
  );
  state = studyCardReducer(state, {
    type: 'EVALUATE',
    result: sampleEval,
    now: 1200
  });
  assert.equal(state.mode, 'evaluated');
  assert.equal(state.glowPulseId, 1);

  // Re-render con misma cardInstanceKey (ej. cambio de deck por requeue o recálculo de ejercicio) NO borra evaluated
  state = studyCardReducer(state, {
    type: 'SYNC_CARD',
    cardInstanceKey: '0:0:card-a:practice',
    initialMode: 'question'
  });
  assert.equal(state.mode, 'evaluated');
  assert.ok(state.evaluated);

  // Enter mantenido (enterLockedUntilKeyUp=true) o demasiado rápido (<180ms) se ignora
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: state.rawInput,
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 1300,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: true,
      evaluatedAt: state.evaluatedAt
    }),
    'ignore'
  );
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: state.rawInput,
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 1350,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: false,
      evaluatedAt: state.evaluatedAt
    }),
    'ignore'
  );

  // 2do Enter tras soltar tecla y >= 180ms -> avanza a siguiente ficha
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: state.rawInput,
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 1450,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: false,
      evaluatedAt: state.evaluatedAt
    }),
    'advance_evaluated'
  );

  // Al cambiar cardInstanceKey a la ficha siguiente, vuelve limpio a question
  state = studyCardReducer(state, {
    type: 'SYNC_CARD',
    cardInstanceKey: '0:1:card-i:practice',
    initialMode: 'question'
  });
  assert.equal(state.mode, 'question');
  assert.equal(state.evaluated, null);
  assert.equal(state.rawInput, '');
});

test('Guardias IME y panel Ver respuesta impiden envío accidental', () => {
  let state = createInitialCardMachineState('0:0:card-ka:practice', 'question');
  state = studyCardReducer(state, {
    type: 'SET_INPUT',
    rawInput: 'ka',
    displayInput: 'か'
  });

  // Composición IME activa o recién terminada (<80ms) se ignora
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: false,
      practiceModality: 'keyboard',
      rawInput: 'ka',
      isRepeat: false,
      isComposing: true,
      keyCode: 229,
      now: 2000,
      lastCompositionEndAt: 1990,
      enterLockedUntilKeyUp: false,
      evaluatedAt: 0
    }),
    'ignore'
  );
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: false,
      practiceModality: 'keyboard',
      rawInput: 'ka',
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 2040,
      lastCompositionEndAt: 2000,
      enterLockedUntilKeyUp: false,
      evaluatedAt: 0
    }),
    'ignore'
  );

  // Con panel Ver respuesta abierto, Enter cierra el panel y NO evalúa la ficha
  state = studyCardReducer(state, { type: 'OPEN_REVEAL' });
  assert.equal(state.revealOpen, true);
  assert.equal(state.usedReveal, true);
  assert.equal(
    decideEnterKeyAction({
      mode: state.mode,
      revealOpen: state.revealOpen,
      practiceModality: 'keyboard',
      rawInput: 'ka',
      isRepeat: false,
      isComposing: false,
      keyCode: 13,
      now: 2500,
      lastCompositionEndAt: 0,
      enterLockedUntilKeyUp: false,
      evaluatedAt: 0
    }),
    'close_reveal'
  );
});

test('isImeCompositionEvent protege keyCode 229 incluso con isComposing=false y ventana de 80ms', () => {
  assert.equal(
    isImeCompositionEvent({ isComposing: false, keyCode: 229 }),
    true
  );
  assert.equal(
    isImeCompositionEvent({ nativeEvent: { isComposing: false, keyCode: 229 } }),
    true
  );
  assert.equal(
    isImeCompositionEvent({ nativeEvent: { isComposing: true, keyCode: 13 } }),
    true
  );
  assert.equal(
    isImeCompositionEvent({ isComposing: false, keyCode: 13 }, 1000, 1050),
    true
  );
  assert.equal(
    isImeCompositionEvent({ isComposing: false, keyCode: 13 }, 1000, 1080),
    false
  );
  assert.equal(
    isImeCompositionEvent({ nativeEvent: { isComposing: false, keyCode: 13 } }),
    false
  );
});
