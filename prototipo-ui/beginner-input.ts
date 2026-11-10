import { itemFor, type Task } from '../src/course/catalog';
import { expectedAnswer, type Attempt } from '../src/course/session';
import {
  convertRomajiIncremental,
  finalizeConvertedInput
} from '../src/learning/input-conversion';

export type InputScriptMode = 'hiragana' | 'katakana' | 'latin';

export interface InputModeDescriptor {
  id: InputScriptMode;
  badge: string;
  label: string;
  placeholder: string;
}

export function defaultInputScriptMode(task: Task): InputScriptMode {
  if (task.kind === 'kana') {
    return 'hiragana';
  }
  return 'latin';
}

export function inputModeForTask(task: Task): 'hiragana' | 'katakana' | 'spanish' {
  if (task.kind === 'kana') return 'hiragana';
  return 'spanish';
}

export function describeInputMode(task: Task, modeOverride?: InputScriptMode): InputModeDescriptor {
  const activeMode = modeOverride ?? defaultInputScriptMode(task);
  if (activeMode === 'hiragana') {
    return {
      id: 'hiragana',
      badge: 'あ Hiragana',
      label: 'Escribe con tu teclado normal (romaji → あ) o IME japonés',
      placeholder: 'Escribe aquí y pulsa Enter…'
    };
  }
  if (activeMode === 'katakana') {
    return {
      id: 'katakana',
      badge: 'ア Katakana',
      label: 'Conversión automática a katakana (romaji → ア)',
      placeholder: 'Escribe aquí y pulsa Enter…'
    };
  }
  if (task.kind === 'romaji') {
    return {
      id: 'latin',
      badge: 'A Romaji',
      label: 'Escribe la lectura en letras latinas y pulsa Enter',
      placeholder: 'Ej.: a, i, ka…'
    };
  }
  return {
    id: 'latin',
    badge: 'A Español',
    label: 'Escribe el significado en español y pulsa Enter',
    placeholder: 'Escribe el significado…'
  };
}

export function transformBeginnerInput(
  task: Task,
  rawValue: string,
  isComposing = false,
  modeOverride?: InputScriptMode
): string {
  if (isComposing) {
    return rawValue;
  }
  const activeMode = modeOverride ?? defaultInputScriptMode(task);
  return convertRomajiIncremental(rawValue, activeMode).value;
}

export function finalizeBeginnerInput(
  task: Task,
  rawValue: string,
  modeOverride?: InputScriptMode
): string {
  const activeMode = modeOverride ?? defaultInputScriptMode(task);
  return finalizeConvertedInput(rawValue, activeMode).trim();
}

export function convertBeginnerEdit(
  rawValue: string,
  task: Task,
  options?: { isComposing?: boolean; modeOverride?: InputScriptMode }
): string {
  return transformBeginnerInput(task, rawValue, Boolean(options?.isComposing), options?.modeOverride);
}

export function finalizeBeginnerAnswer(
  rawValue: string,
  task: Task,
  modeOverride?: InputScriptMode
): string {
  return finalizeBeginnerInput(task, rawValue, modeOverride);
}

export function nearDifference(given: string, expected: string): string {
  const cleanGiven = given.trim();
  const cleanExpected = expected.trim();
  if (!cleanGiven) {
    return `Respuesta vacía. Se esperaba «${cleanExpected}».`;
  }
  if (cleanGiven === cleanExpected) {
    return 'Coincidencia exacta.';
  }

  const givenChars = Array.from(cleanGiven);
  const expectedChars = Array.from(cleanExpected);
  const maxLen = Math.max(givenChars.length, expectedChars.length);

  for (let i = 0; i < maxLen; i += 1) {
    const g = givenChars[i];
    const e = expectedChars[i];
    if (g !== e) {
      const pos = i + 1;
      if (g === undefined) {
        return `Faltó completar desde la posición ${pos} («${expectedChars.slice(i).join('')}»). Forma completa: «${cleanExpected}».`;
      }
      if (e === undefined) {
        return `Sobró «${givenChars.slice(i).join('')}» al final. Forma exacta: «${cleanExpected}».`;
      }
      return `Diferencia en posición ${pos}: escribiste «${g}» en lugar de «${e}» (esperado: «${cleanExpected}»).`;
    }
  }

  return `Tu respuesta fue «${cleanGiven}»; la forma esperada es «${cleanExpected}».`;
}

export function feedbackForAttempt(
  attempt: Attempt,
  task: Task
): {
  tone: 'independent' | 'assisted' | 'correction' | 'incorrect';
  headline: string;
  explanation: string;
} {
  const item = itemFor(task.itemId);
  const expected = expectedAnswer(task);

  if (attempt.correct && !attempt.assisted && !attempt.correction) {
    return {
      tone: 'independent',
      headline: `Dominio verificado («${expected}»)`,
      explanation: item?.mnemonic
        ? `${item.jp} (${item.romaji})${item.meaning ? ` — «${item.meaning}»` : ''}. ${item.mnemonic}`
        : `Recuperación escrita sin pistas verificada para ${item?.jp ?? expected}.`
    };
  }

  if (attempt.correct && attempt.assisted) {
    return {
      tone: 'assisted',
      headline: `Correcto con pista («${expected}») · Se comprobará sin ayuda más adelante`,
      explanation:
        'Acertaste con ayuda. El bloque volverá a preguntarte esta pieza sin pistas antes de darla por dominada.'
    };
  }

  if (attempt.correct && attempt.correction) {
    return {
      tone: 'correction',
      headline: `Corrección registrada («${expected}») · Reprogramada para verificación sin ayuda`,
      explanation:
        'Escribir la forma correcta fija el trazo, pero la pieza volverá a aparecer unos pasos más adelante para confirmar tu recuerdo independiente.'
    };
  }

  return {
    tone: 'incorrect',
    headline: `Revisa y escribe «${expected}»`,
    explanation: nearDifference(attempt.given, expected)
  };
}
