import type { ResponseSpec, Task } from './catalog';
import instructions from './response-instructions.json';

/** Outcome válidos para el contrato de cada familia; abiertas nunca se califican automáticamente. */
export function isResponseOutcomeAllowed(kind: unknown, outcome: unknown): boolean {
  return kind === 'open-response'
    ? outcome === 'omitted' || outcome === 'submitted-for-review'
    : outcome === 'correct' || outcome === 'wrong' || outcome === 'omitted' || outcome === 'redirected';
}

/** Respuestas breves en español o japonés; el contrato puede acotar kana o permitir grafía japonesa mixta. */
export function shortAnswerResponseSupported(spec: ResponseSpec, allowJapaneseFreeText = false): boolean {
  return spec.input === 'keyboard' && (
    spec.language === 'es' && spec.system === 'free-text' ||
    allowJapaneseFreeText && spec.language === 'ja' && spec.system === 'free-text' ||
    spec.language === 'ja' && ['romaji', 'hiragana', 'katakana'].includes(spec.system)
  );
}

/** Idioma del texto de respuesta; no se deduce del estímulo ni del tipo de tarea. */
export function responseLanguageTag(spec: ResponseSpec): string {
  return spec.language === 'ja' && spec.system === 'romaji' ? 'ja-Latn' : spec.language;
}

/** Consigna de formato sin modelos resueltos; la tarea conserva prioridad editorial. */
export function responseInstruction(task: Pick<Task, 'prompt' | 'kind' | 'responseSpec'>): string {
  if (task.prompt) return task.prompt;
  if (task.kind === 'reading') return instructions.reading;
  if (task.kind === 'meaning') return instructions.meaning;
  if (task.kind === 'writing') return task.responseSpec.system === 'katakana' ? instructions.katakana : instructions.hiragana;
  throw new TypeError('La tarea requiere una consigna editorial explícita.');
}
