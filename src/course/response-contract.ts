import type { ResponseSpec } from './catalog';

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
