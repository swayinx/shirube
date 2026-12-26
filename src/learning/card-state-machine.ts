import type { Item } from '../course/catalog';

export type CardPhaseMode = 'intro' | 'question' | 'evaluated' | 'summary';

export interface CardEvaluationResult {
  correct: boolean;
  wasIndependentClean: boolean;
  expectedDisplay: string;
  expectedIsJp: boolean;
  givenText: string;
  givenIsJp: boolean;
  confusedItem: Item | undefined;
  orthographyCorrectionEs?: string;
  grammarContrastDiagnosisEs?: string;
  matchedVariantNoteEs?: string;
  itemJp?: string;
  itemReading?: string | null;
  itemRomaji?: string;
  itemMeaningEs?: string | null;
  confusedMeaningsEs?: string[];
  helpfulTipEs?: string | null;
  acceptedSynonymsEs?: string[];
  willRequeue?: boolean;
}

export interface StudyCardMachineState {
  cardInstanceKey: string;
  mode: CardPhaseMode;
  rawInput: string;
  displayInput: string;
  usedReveal: boolean;
  revealOpen: boolean;
  emptySubmitHint: boolean;
  evaluated: CardEvaluationResult | null;
  evaluatedAt: number;
  glowPulseId: number;
}

export type StudyCardMachineAction =
  | { type: 'SYNC_CARD'; cardInstanceKey: string; initialMode: 'intro' | 'question' }
  | { type: 'SET_INPUT'; rawInput: string; displayInput: string }
  | { type: 'OPEN_REVEAL' }
  | { type: 'CLOSE_REVEAL' }
  | { type: 'BLOCK_EMPTY_SUBMIT' }
  | { type: 'EVALUATE'; result: CardEvaluationResult; now: number }
  | { type: 'ENTER_SUMMARY' };

export function createInitialCardMachineState(
  cardInstanceKey: string,
  initialMode: CardPhaseMode = 'question'
): StudyCardMachineState {
  return {
    cardInstanceKey,
    mode: initialMode,
    rawInput: '',
    displayInput: '',
    usedReveal: false,
    revealOpen: false,
    emptySubmitHint: false,
    evaluated: null,
    evaluatedAt: 0,
    glowPulseId: 0
  };
}

/**
 * Reductor puro e inmune a re-renders externos del ciclo estricto de estudio:
 * intro | question -> evaluated -> next card (vía SYNC_CARD) | summary.
 */
export function studyCardReducer(
  state: StudyCardMachineState,
  action: StudyCardMachineAction
): StudyCardMachineState {
  switch (action.type) {
    case 'SYNC_CARD': {
      if (state.cardInstanceKey === action.cardInstanceKey) {
        return state;
      }
      return {
        ...createInitialCardMachineState(action.cardInstanceKey, action.initialMode),
        glowPulseId: state.glowPulseId
      };
    }

    case 'SET_INPUT': {
      if (state.mode !== 'question') return state;
      return {
        ...state,
        rawInput: action.rawInput,
        displayInput: action.displayInput,
        emptySubmitHint: false
      };
    }

    case 'OPEN_REVEAL': {
      if (state.mode === 'summary') return state;
      return {
        ...state,
        usedReveal: state.mode === 'question' ? true : state.usedReveal,
        revealOpen: true,
        emptySubmitHint: false
      };
    }

    case 'CLOSE_REVEAL': {
      if (!state.revealOpen) return state;
      return {
        ...state,
        revealOpen: false
      };
    }

    case 'BLOCK_EMPTY_SUBMIT': {
      if (state.mode !== 'question') return state;
      return {
        ...state,
        emptySubmitHint: true
      };
    }

    case 'EVALUATE': {
      // Solo se puede evaluar desde 'question' y con el panel 'Ver respuesta' cerrado
      if (state.mode !== 'question' || state.revealOpen) {
        return state;
      }
      return {
        ...state,
        mode: 'evaluated',
        emptySubmitHint: false,
        evaluated: action.result,
        evaluatedAt: action.now,
        glowPulseId: state.glowPulseId + 1
      };
    }

    case 'ENTER_SUMMARY': {
      return {
        ...state,
        mode: 'summary',
        revealOpen: false,
        emptySubmitHint: false
      };
    }
  }
}

export interface EnterKeyDecisionInput {
  mode: CardPhaseMode;
  revealOpen: boolean;
  practiceModality: 'keyboard' | 'writing' | 'speech';
  rawInput: string;
  isRepeat: boolean;
  isComposing: boolean;
  keyCode: number;
  now: number;
  lastCompositionEndAt: number;
  enterLockedUntilKeyUp: boolean;
  evaluatedAt: number;
}

export type EnterKeyDecision =
  | 'ignore'
  | 'close_reveal'
  | 'acknowledge_intro'
  | 'block_empty'
  | 'evaluate_question'
  | 'advance_evaluated'
  | 'start_another_batch';

export interface ImeKeyEventLike {
  isComposing?: boolean;
  keyCode?: number;
  nativeEvent?: {
    isComposing?: boolean;
    keyCode?: number;
  };
}

/**
 * Detecta si un evento de teclado ocurre durante composición IME japonesa
 * (incluyendo `keyCode === 229` cuando WebKit/Android/Linux reportan `isComposing: false`)
 * o dentro de la ventana de gracia posterior a `compositionend`.
 */
export function isImeCompositionEvent(
  event: ImeKeyEventLike,
  lastCompositionEndAt?: number,
  now: number = Date.now()
): boolean {
  const isComposing = Boolean(event.nativeEvent?.isComposing ?? event.isComposing);
  const keyCode = event.nativeEvent?.keyCode ?? event.keyCode;
  if (isComposing || keyCode === 229) {
    return true;
  }
  if (lastCompositionEndAt !== undefined && now - lastCompositionEndAt < 80) {
    return true;
  }
  return false;
}

/**
 * Decisión determinista ante tecla Enter: garantiza que cada pregunta pase siempre
 * por 'question' -> 'evaluated' (visible tras 1er Enter) -> 'advance' (2do Enter tras soltar tecla).
 */
export function decideEnterKeyAction(input: EnterKeyDecisionInput): EnterKeyDecision {
  if (
    input.isRepeat ||
    input.enterLockedUntilKeyUp ||
    isImeCompositionEvent(
      { isComposing: input.isComposing, keyCode: input.keyCode },
      input.lastCompositionEndAt,
      input.now
    )
  ) {
    return 'ignore';
  }

  if (input.revealOpen) {
    return 'close_reveal';
  }

  if (input.mode === 'summary') {
    return 'start_another_batch';
  }

  if (input.mode === 'intro') {
    return 'acknowledge_intro';
  }

  if (input.mode === 'evaluated') {
    if (input.now - input.evaluatedAt < 180) {
      return 'ignore';
    }
    return 'advance_evaluated';
  }

  // mode === 'question'
  if (input.practiceModality === 'keyboard') {
    if (input.rawInput.trim().length === 0) {
      return 'block_empty';
    }
    return 'evaluate_question';
  }

  return 'ignore';
}
