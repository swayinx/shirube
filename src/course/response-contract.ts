import type { Objective, ResponseSpec, Task } from './catalog';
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

/** Una respuesta abierta conserva el formato declarado y nunca implica calificación. */
export function openResponseSupported(spec: ResponseSpec): boolean {
  return spec.input === 'keyboard' && spec.system === 'free-text' && ['ja', 'es'].includes(spec.language);
}

export function responseFormatLabel(spec: ResponseSpec): string {
  const formats = instructions.formats as Record<string, Record<string, string>>;
  const label = formats[spec.language]?.[spec.system];
  if (!label) throw new TypeError(`Unknown response format: ${spec.language}/${spec.system}`);
  return label;
}

export function practiceHeadingForDimension(dimension: Objective['dimension']): string | undefined {
  return (instructions.practiceHeadings as Record<string,string>)[dimension];
}
export const listeningPracticeHeading = instructions.practiceHeadings['listening-comprehension'];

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


export function inputModeForResponse(spec: ResponseSpec): 'latin' | 'hiragana' | 'katakana' {
  if (spec.input !== 'keyboard') throw new Error(`Unsupported response input: ${spec.input}`);
  if (spec.system === 'romaji' || spec.system === 'free-text') return 'latin';
  if (spec.system === 'hiragana' || spec.system === 'katakana') return spec.system;
  throw new Error(`Unsupported keyboard response system: ${spec.system}`);
}

/** Shared by source catalog and hydrated runtime; no curricular lookup is duplicated. */
export function validateTaskResponseContract(taskValue: Task, resolveObjective: (task: Task) => Objective): void {
  if (taskValue.evidenceRevision !== undefined && (!Number.isSafeInteger(taskValue.evidenceRevision) || taskValue.evidenceRevision < 1)) throw new TypeError(`Invalid evidence revision: ${taskValue.id}`);
  if (taskValue.payloadLoading === 'deferred') return;
  inputModeForResponse(taskValue.responseSpec);
  if (taskValue.kind === 'short-answer' && (!taskValue.prompt?.trim() || !Array.isArray(taskValue.acceptedAnswers) || !taskValue.acceptedAnswers.length || taskValue.acceptedAnswers.some(answer => typeof answer !== 'string' || !answer.trim()))) throw new TypeError(`Short answer requires a prompt and declared answers: ${taskValue.id}`);
  if (taskValue.kind === 'open-response' && (!taskValue.prompt?.trim() || !taskValue.stimulus?.trim() || !taskValue.rubricRef?.trim() || !taskValue.modelAnswer?.trim() || !Array.isArray(taskValue.selfCheckCriteria) || !taskValue.selfCheckCriteria.length || taskValue.selfCheckCriteria.some(value => typeof value !== 'string' || !value.trim()) || taskValue.acceptedAnswers !== undefined || !openResponseSupported(taskValue.responseSpec))) throw new TypeError(`Open response requires a prompt, stimulus, rubric, model answer, self-check criteria, and supported keyboard free text: ${taskValue.id}`);
  const objective = resolveObjective(taskValue);
  if (taskValue.audioRef && objective.dimension !== 'listening-comprehension') throw new TypeError(`Audio references require a listening objective: ${taskValue.id}`);
  const compatible = objective.itemId === taskValue.itemId && (
    taskValue.kind === 'reading'
      ? objective.dimension === 'kana-decoding' && objective.modality === 'reading' && taskValue.responseSpec.language === 'ja' && taskValue.responseSpec.system === 'romaji'
      : taskValue.kind === 'writing'
        ? objective.dimension === 'written-form-production' && objective.modality === 'written-production' && taskValue.responseSpec.language === 'ja' && ['hiragana', 'katakana'].includes(taskValue.responseSpec.system)
        : taskValue.kind === 'meaning'
          ? objective.dimension === 'lexical-meaning-retrieval' && objective.modality === 'reading' && taskValue.responseSpec.language === 'es' && taskValue.responseSpec.system === 'free-text'
          : taskValue.kind === 'short-answer'
            ? objective.dimension === 'listening-comprehension' && objective.modality === 'listening'
              ? shortAnswerResponseSupported(taskValue.responseSpec) && (!!taskValue.audioRef?.trim() || !!taskValue.textRef?.trim()) && !!taskValue.prompt?.trim() && Array.isArray(taskValue.acceptedAnswers) && taskValue.acceptedAnswers.length > 0
              : ((objective.dimension === 'kana-structure-retrieval' || objective.dimension === 'orthographic-understanding') && objective.modality === 'reading' || objective.dimension === 'written-structure-retrieval' && objective.modality === 'written-production') && shortAnswerResponseSupported(taskValue.responseSpec, objective.dimension === 'written-structure-retrieval' || objective.dimension === 'orthographic-understanding') && !!taskValue.prompt && Array.isArray(taskValue.acceptedAnswers) && taskValue.acceptedAnswers.length > 0
            : taskValue.kind === 'open-response' && (objective.dimension === 'listening-comprehension' && objective.modality === 'listening' && (!!taskValue.audioRef?.trim() || !!taskValue.textRef?.trim()) || taskValue.responseSpec.language === 'ja' && (objective.dimension === 'inferential-comprehension' && objective.modality === 'reading' || objective.dimension === 'register-production' && objective.modality === 'written-production')));
  if (!compatible) throw new TypeError(`Task response/objective mismatch: ${taskValue.id}`);
}
