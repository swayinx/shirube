import { getAudioManifestEntry, hasAudioAsset } from '../audio/index';
import { type Item, type StageId } from '../course/catalog';
import { isDerivedModalityUnlockedForItem } from '../course/eligibility';
import type { FsrsModalityKey } from '../course/fsrs-scheduler';
import { GRAMMAR_SCHEMAS } from '../course/grammar-schemas';
import reviewPolicy from '../course/review-policy.json';
import {
  convertRomajiIncremental,
  finalizeConvertedInput
} from './input-conversion';

export type StudyPieceType = 'kana' | 'palabra' | 'kanji' | 'frase';
export type ExerciseType = 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6';
export type LoggedExerciseType = ExerciseType | 'HW' | 'legacy-copy';
export type CueKind = 'meaning' | 'audio' | 'kanji' | 'kana' | 'cloze' | 'jp_meaning';
export type ExpectedScript = 'kana' | 'romaji' | 'spanish';
export type ScriptBadgeTone = 'brand' | 'info' | 'neutral';

export interface ScriptBadgeSpec {
  code: string;
  labelEs: string;
  tone: ScriptBadgeTone;
}

export interface ExerciseAudioPolicy {
  allowAutoPlayOnShow: boolean;
  allowManualAudioBeforeAnswer: boolean;
  allowSpaceShortcutBeforeAnswer: boolean;
  playFeedbackAudioAfterSubmit: boolean;
}

export interface OrthographyWarningSpec {
  wrongCandidate: string;
  messageEs: string;
}

export interface GeneratedExercise {
  itemId: string;
  pieceType: StudyPieceType;
  exerciseType: ExerciseType;
  cueKind: CueKind;
  expectedScript: ExpectedScript;
  conversionOn: boolean;
  badgeLabelEs: string;
  scriptBadgeEs: ScriptBadgeSpec;
  cuePrimaryText: string;
  cuePrimaryIsJp: boolean;
  cueSecondaryText: string | null;
  inputInstructionEs: string;
  placeholderEs: string;
  expectedAnswer: string;
  acceptedAnswers: string[];
  audioPolicy: ExerciseAudioPolicy;
  orthographyWarnings?: OrthographyWarningSpec[];
}

export function buildScriptBadge(
  expectedScript: ExpectedScript,
  conversionOn: boolean
): ScriptBadgeSpec {
  if (expectedScript === 'spanish') {
    return { code: 'ES', labelEs: 'Español directo', tone: 'info' };
  }
  if (expectedScript === 'romaji') {
    return { code: 'abc', labelEs: 'Romaji literal', tone: 'neutral' };
  }
  return {
    code: 'あ',
    labelEs: conversionOn ? 'Kana automático' : 'Kana',
    tone: 'brand'
  };
}

/**
 * Determina el tipo de pieza ('kana' | 'palabra' | 'kanji' | 'frase') a partir del ítem del catálogo.
 * - 'kana': vocales y moras de la fila K (kind === 'vowel' | 'k').
 * - 'frase': expresiones completas de cortesía/supervivencia (kind === 'phrase').
 * - 'kanji': ítems a partir de N5 que enseñan su representación en kanji (kanjiExposure) o kind === 'kanji'.
 * - 'palabra': vocabulario y partículas en hiragana (Fundamentos y palabras puramente en kana de N5–N4).
 */
export function classifyPieceType(item: Item | undefined, isSentenceTask = false): StudyPieceType {
  if (isSentenceTask || item?.kind === 'phrase') return 'frase';
  if (!item) return 'palabra';
  if (item.kind === 'vowel' || item.kind === 'k' || item.kind === 'katakana') {
    return 'kana';
  }
  if (item.kind === 'kanji') {
    return 'kanji';
  }
  if (item.stage === 'Fundamentos') {
    return 'palabra';
  }
  if (
    item.batchId !== 'lote-3-nf01' &&
    item.batchId !== 'lote-5-nf02-kanji1000' &&
    (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp) ||
      Boolean(item.kanjiExposure))
  ) {
    return 'kanji';
  }
  return 'palabra';
}

/**
 * Normalización canónica para el invariante anticopia (Parte 1.1):
 * NFKC, minúsculas, sin espacios en blanco y sin prolongador ー.
 */
export function normalizeForCopyCheck(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/ー/g, '')
    .trim();
}

/**
 * Normalización estricta para evaluación de respuestas:
 * NFKC, minúsculas, sin espacios en blanco, CONSERVANDO prolongador «ー» y sokuon «っ/ッ».
 */
export function normalizeForAnswerEvaluation(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .trim();
}

/**
 * Normalización tolerante para respuestas en español (P6):
 * elimina diacríticos (NFD), signos de puntuación y espacios múltiples.
 */
export function normalizeForSpanishEvaluation(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[¡!¿?.,;:«»"'()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingSpanishArticle(normalizedEs: string): string {
  const stripped = normalizedEs.replace(/^(?:el|la|los|las|un|una|unos|unas)\s+/, '').trim();
  return stripped.length >= 2 ? stripped : normalizedEs;
}

/**
 * Política de reproducción de audio por tipo de ejercicio:
 * Solo P2 (dictado) permite reproducción previa o atajo de Espacio antes de responder.
 * P1, P3, P4, P5 y P6 bloquean audio previo para evitar atajos auditivos y reproducen al confirmar.
 */
export function buildAudioPolicyForExerciseType(
  exerciseType: ExerciseType
): ExerciseAudioPolicy {
  if (exerciseType === 'P2') {
    return {
      allowAutoPlayOnShow: true,
      allowManualAudioBeforeAnswer: true,
      allowSpaceShortcutBeforeAnswer: true,
      playFeedbackAudioAfterSubmit: false
    };
  }
  return {
    allowAutoPlayOnShow: false,
    allowManualAudioBeforeAnswer: false,
    allowSpaceShortcutBeforeAnswer: false,
    playFeedbackAudioAfterSubmit: true
  };
}

/**
 * Comprueba si alguna de las cadenas visibles de la pista es igual a una respuesta aceptada
 * o la contiene como subcadena una vez normalizadas ambas (Parte 1.1).
 */
export function doesCueContainAnswer(
  cueTexts: Array<string | null | undefined>,
  acceptedAnswers: string[]
): { violates: boolean; offendingCue?: string; offendingAnswer?: string } {
  const normalizedAnswers = acceptedAnswers
    .map((ans) => normalizeForCopyCheck(ans))
    .filter((ans) => ans.length > 0);

  for (const rawCue of cueTexts) {
    if (!rawCue) continue;
    const normCue = normalizeForCopyCheck(rawCue);
    if (!normCue) continue;

    for (const normAns of normalizedAnswers) {
      if (normCue === normAns || normCue.includes(normAns)) {
        return {
          violates: true,
          offendingCue: rawCue,
          offendingAnswer: normAns
        };
      }
    }
  }

  return { violates: false };
}

/**
 * Determina si hay audio disponible para un ítem a partir del manifest de audio (Parte 2.1).
 * Si un ítem no tiene archivo o voz verificada en el manifest, devuelve false:
 * su ficha no muestra botón de audio y P2 no se ofrece para él.
 */
export function isAudioAvailableForItem(item: Item): boolean {
  return hasAudioAsset(item.audioAssetId);
}

/**
 * Devuelve true únicamente cuando el archivo de audio del ítem está marcado como 'revisado-fuente'.
 * Permite distinguir en la interfaz entre 'Audio (verificado)' y 'Audio (síntesis local)'.
 */
export function isAudioVerifiedForItem(item: Item): boolean {
  const entry = getAudioManifestEntry(item.audioAssetId);
  return entry?.reviewStatus === 'revisado-fuente';
}

/**
 * Limpia comillas angulares editoriales («») y espacios redundantes para mostrar español legible.
 */
export function cleanDisplayEs(raw: string | null | undefined): string {
  return (raw ?? '').replace(/[«»]/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Construye la pista en español con matiz del catálogo para P1 (significado → japonés),
 * eliminando cualquier transcripción romaji o carácter japonés entre paréntesis para no filtrar la respuesta.
 */
export function buildSpanishMeaningCue(item: Item): string {
  const SpecificNuances: Record<string, string> = {
    ao: 'el color azul (sustantivo)',
    aoi: 'azul (adjetivo descriptivo)',
    iku: 'ir (forma llana de diccionario)',
    ikimasu: 'ir (forma cortés)',
    onegaishimasu: 'por favor (al pedir un servicio o encargo)',
    kudasai: 'deme / por favor (al pedir un objeto o acción)',
    'wa-particle': 'marcador de tema de la frase (partícula)',
    'wo-particle': 'marcador de objeto directo (partícula)',
    'he-particle': 'hacia / dirección de movimiento (partícula)',
    'no-particle': 'de / posesión o conexión entre sustantivos (partícula)',
    'desu-copula': 'es / soy / está (cópula cortés)'
  };

  if (SpecificNuances[item.id]) {
    return SpecificNuances[item.id]!;
  }

  const base = cleanDisplayEs(item.meaning ?? 'sonido vocálico');
  // Limpiar cualquier carácter japonés o romaji explícito entre paréntesis
  return base
    .replace(/\([^)]*[\u3040-\u30ff\u4e00-\u9faf][^)]*\)/g, '')
    .replace(/\(partícula\s+[a-z]+\)/gi, '(partícula)')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPECIFIC_SPANISH_MEANINGS: Record<string, string[]> = {
  ao: ['el color azul', 'color azul', 'azul'],
  aoi: ['azul'],
  'wa-particle': ['tema', 'marcador de tema', 'particula de tema', 'marcador de tema de la frase'],
  'wo-particle': ['objeto directo', 'marcador de objeto directo', 'particula de objeto directo'],
  'he-particle': ['hacia', 'direccion', 'a'],
  'no-particle': ['de', 'posesion', 'conexion entre sustantivos'],
  'desu-copula': ['es', 'soy', 'esta', 'ser', 'copula cortes']
};

interface AcceptedMeaningCatalogEntry {
  acceptedMeanings?: string[];
  origin?: string[];
  reviewStatus?: string;
}

const ALL_ACCEPTED_MEANINGS_STAGES: readonly StageId[] = [
  'Fundamentos',
  'N5',
  'N4',
  'N3',
  'N2',
  'N1'
];

const acceptedMeaningsCache: Record<string, AcceptedMeaningCatalogEntry> = {};
const loadedAcceptedMeaningsStages = new Set<StageId>();
const acceptedMeaningsPromises = new Map<StageId, Promise<void>>();

function importAcceptedMeaningsShard(
  stage: StageId
): Promise<{
  default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
  entries?: Record<string, AcceptedMeaningCatalogEntry>;
}> {
  switch (stage) {
    case 'Fundamentos':
      return import('../generated/stage-shards/accepted-meanings-Fundamentos.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
    case 'N5':
      return import('../generated/stage-shards/accepted-meanings-N5.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
    case 'N4':
      return import('../generated/stage-shards/accepted-meanings-N4.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
    case 'N3':
      return import('../generated/stage-shards/accepted-meanings-N3.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
    case 'N2':
      return import('../generated/stage-shards/accepted-meanings-N2.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
    case 'N1':
      return import('../generated/stage-shards/accepted-meanings-N1.json') as Promise<{
        default?: { entries?: Record<string, AcceptedMeaningCatalogEntry> };
        entries?: Record<string, AcceptedMeaningCatalogEntry>;
      }>;
  }
}

export function isAcceptedMeaningsStageLoaded(stage: StageId): boolean {
  return loadedAcceptedMeaningsStages.has(stage);
}

/**
 * Carga diferida y cacheada por nivel de los shards de `accepted-meanings`
 * para mantener el chunk inicial por debajo del presupuesto gzip.
 */
export function ensureAcceptedMeaningsLoaded(
  stage: StageId = 'Fundamentos'
): Promise<Record<string, AcceptedMeaningCatalogEntry>> {
  if (loadedAcceptedMeaningsStages.has(stage)) {
    return Promise.resolve(acceptedMeaningsCache);
  }
  let promise = acceptedMeaningsPromises.get(stage);
  if (!promise) {
    promise = importAcceptedMeaningsShard(stage)
      .then((mod) => {
        const entries = mod.default?.entries ?? mod.entries ?? {};
        Object.assign(acceptedMeaningsCache, entries);
        loadedAcceptedMeaningsStages.add(stage);
      })
      .catch((err) => {
        acceptedMeaningsPromises.delete(stage);
        throw err;
      });
    acceptedMeaningsPromises.set(stage, promise);
  }
  return promise.then(() => acceptedMeaningsCache);
}

export async function ensureAllAcceptedMeaningsLoaded(): Promise<
  Record<string, AcceptedMeaningCatalogEntry>
> {
  await Promise.all(
    ALL_ACCEPTED_MEANINGS_STAGES.map((stage) => ensureAcceptedMeaningsLoaded(stage))
  );
  return acceptedMeaningsCache;
}

export function getEnrichedAcceptedMeanings(itemId: string): string[] {
  return acceptedMeaningsCache[itemId]?.acceptedMeanings ?? [];
}

/**
 * Extrae respuestas válidas en español para P6 (japonés → español),
 * limpiando transcripciones romaji/kanji entre paréntesis y admitiendo sinónimos declarados.
 */
export function buildAcceptedSpanishAnswers(item: Item): {
  expectedAnswer: string;
  acceptedAnswers: string[];
} {
  const cueNormJp = new Set(
    [item.jp, item.reading]
      .filter(Boolean)
      .map((t) => normalizeForCopyCheck(t))
      .filter((t) => t.length > 0)
  );
  const isSafeFromCopy = (cand: string): boolean => {
    const norm = normalizeForCopyCheck(cand);
    if (!norm) return false;
    for (const jpNorm of cueNormJp) {
      if (jpNorm === norm || jpNorm.includes(norm)) return false;
    }
    return true;
  };

  const candidates = new Set<string>();
  const specificList = SPECIFIC_SPANISH_MEANINGS[item.id];
  if (specificList) {
    for (const entry of specificList) {
      if (isSafeFromCopy(entry)) candidates.add(entry.trim());
    }
  }

  for (const acc of item.acceptedMeanings ?? []) {
    const cleaned = cleanDisplayEs(acc);
    if (cleaned && isSafeFromCopy(cleaned)) {
      candidates.add(cleaned);
    }
  }

  for (const acc of getEnrichedAcceptedMeanings(item.id)) {
    const cleaned = cleanDisplayEs(acc);
    if (cleaned && isSafeFromCopy(cleaned)) {
      candidates.add(cleaned);
    }
  }

  const rawMeaning = cleanDisplayEs(item.meaning)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (rawMeaning && isSafeFromCopy(rawMeaning)) {
    candidates.add(rawMeaning);
  }
  for (const part of rawMeaning.split(/[;/,]/)) {
    const cleanPart = part.trim();
    if (cleanPart.length >= 2 && isSafeFromCopy(cleanPart)) {
      candidates.add(cleanPart);
    }
  }

  const cueFallback = buildSpanishMeaningCue(item)
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cueFallback && isSafeFromCopy(cueFallback)) {
    candidates.add(cueFallback);
  }

  const arr = Array.from(candidates);
  const expectedAnswer =
    item.acceptedMeanings?.[0]?.trim() ||
    rawMeaning ||
    arr[0] ||
    'significado';

  return {
    expectedAnswer,
    acceptedAnswers: arr.length > 0 ? arr : [expectedAnswer]
  };
}

/**
 * Construye las respuestas aceptadas para un ítem según el tipo de ejercicio y el script esperado (Parte 1.5).
 */
export function buildAcceptedAnswers(
  item: Item,
  exerciseType: ExerciseType,
  expectedScript: ExpectedScript
): { expectedAnswer: string; acceptedAnswers: string[] } {
  if (expectedScript === 'spanish') {
    return buildAcceptedSpanishAnswers(item);
  }
  if (expectedScript === 'romaji') {
    const cleanRomaji = item.romaji.trim().toLowerCase();
    const romajiSet = new Set<string>([cleanRomaji]);
    for (const v of item.acceptedRomaji ?? []) {
      if (v && v.trim()) romajiSet.add(v.trim().toLowerCase());
    }
    return {
      expectedAnswer: cleanRomaji,
      acceptedAnswers: Array.from(romajiSet)
    };
  }

  // Script esperado: kana
  const readingKana = (item.reading || item.jp).trim();
  const forbiddenWrongCandidates = new Set(
    (item.orthographyWarnings ?? []).map((w) => normalizeForAnswerEvaluation(w.wrongCandidate))
  );
  const primaryKana =
    forbiddenWrongCandidates.size > 0
      ? item.jp.trim()
      : exerciseType === 'P3' || /[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp)
        ? readingKana
        : (item.jp || item.reading).trim();
  const candidates = new Set<string>();

  if (
    readingKana &&
    !forbiddenWrongCandidates.has(normalizeForAnswerEvaluation(readingKana))
  ) {
    candidates.add(readingKana);
  }
  for (const k of item.acceptedKana ?? []) {
    if (k && k.trim()) {
      if (
        (exerciseType === 'P3' && /[\u4e00-\u9faf\u3400-\u4dbf]/.test(k)) ||
        /[0-9０-９]/.test(k)
      ) {
        continue;
      }
      candidates.add(k.trim());
    }
  }

  // En ejercicios distintos de P3, si la superficie jp no contiene kanji ni dígitos arábigos, añadirla
  if (
    exerciseType !== 'P3' &&
    item.jp &&
    !/[\u4e00-\u9faf\u3400-\u4dbf0-9０-９]/.test(item.jp)
  ) {
    candidates.add(item.jp.trim());
  }

  // Partículas con ortografía histórica fija: eliminar cualquier forma fonética prohibida en orthographyWarnings
  for (const cand of Array.from(candidates)) {
    if (forbiddenWrongCandidates.has(normalizeForAnswerEvaluation(cand))) {
      candidates.delete(cand);
    }
  }

  // En P1 (significado → japonés) y P2 (dictado), para palabras con kanji se acepta la lectura en kana
  // y también la forma en kanji si el alumno escribe con IME japonés, excepto en P3 donde la pista es el kanji.
  if (
    (exerciseType === 'P1' || exerciseType === 'P2') &&
    item.kanjiExposure?.char
  ) {
    candidates.add(item.kanjiExposure.char.trim());
  }

  return {
    expectedAnswer: primaryKana,
    acceptedAnswers: Array.from(candidates)
  };
}

/**
 * Construye una oración en japonés con hueco (cloze) para P5 garantizando que ninguna
 * respuesta aceptada permanezca visible dentro de la oración.
 */
export function buildClozeSentenceForItem(
  item: Item,
  acceptedAnswers: string[],
  attemptNumber = 1
): { clozeJp: string; translationEs: string } {
  const grammarExamples =
    item.kind === 'grammar' ? GRAMMAR_SCHEMAS[item.id]?.examples : undefined;
  let baseSentence = item.contextSentence || `${item.jp}。`;
  let rawTranslation = (item.contextTranslation || item.meaning || '')
    .replace(/\(.*?\)/g, '')
    .trim();

  if (grammarExamples && grammarExamples.length > 0) {
    const safeAttempt = Math.max(1, Math.floor(attemptNumber));
    const chosenExample = grammarExamples[(safeAttempt - 1) % grammarExamples.length]!;
    const joined = chosenExample.tokens
      .map((tok) =>
        tok.role === 'connector' && tok.jp === item.jp ? '［ ＿＿ ］' : tok.jp
      )
      .join(' ');
    if (joined.includes('［ ＿＿ ］')) {
      baseSentence = `${joined}。`;
      rawTranslation = chosenExample.translationEs;
    }
  }

  // Formas a enmascarar dentro de la oración japonesa
  const tokensToMask = new Set<string>([
    item.jp,
    item.reading,
    ...acceptedAnswers
  ]);

  if (item.id === 'to-omoimasu') {
    tokensToMask.add('と おもいます');
    tokensToMask.add('とおもいます');
  } else if (item.id === 'nikanshite') {
    tokensToMask.add('に かんして');
    tokensToMask.add('にかんして');
  } else if (item.id === 'minaosu') {
    tokensToMask.add('みなおします');
    tokensToMask.add('みなおさ');
    tokensToMask.add('みなおす');
  }

  let masked = baseSentence;
  const sortedTokens = Array.from(tokensToMask)
    .filter((t) => t && t.trim().length > 0)
    .sort((a, b) => b.length - a.length);

  for (const token of sortedTokens) {
    if (masked.includes(token)) {
      masked = masked.split(token).join('［ ＿＿ ］');
    }
  }

  // Si aún quedara alguna coincidencia sin espacios (por ejemplo espacios intermedios), reemplazar
  for (const ans of acceptedAnswers) {
    const normAns = normalizeForCopyCheck(ans);
    if (normAns && normalizeForCopyCheck(masked).includes(normAns)) {
      masked = '［ ＿＿ ］';
    }
  }

  return {
    clozeJp: masked,
    translationEs: rawTranslation || buildSpanishMeaningCue(item)
  };
}

/**
 * Elección determinista del tipo de ejercicio:
 * Función pura de (itemId, attemptNumber, lastExerciseType, audioAvailable).
 * - Kanji usa P3 (kanji → lectura), P6 (japonés → español) y P1 (significado → lectura).
 * - Kana usa P4 (kana → romaji) y P2 (dictado audio → kana).
 * - Frases usan P6 (frase japonesa → español), P5 (frase con hueco) y P1 (significado → japonés).
 * - Palabras con audio alternan según `reviewPolicy.wordExerciseSequence` (['P6','P1','P6','P2']):
 *   primero reconocimiento receptivo (P6), luego producción (P1) y ~25% dictado (P2).
 * - Palabras sin audio alternan P6 → P1 (o P3/P5 si tienen kanji u oración).
 * Nunca devuelve dos ejercicios consecutivos del mismo tipo cuando existe alternativa.
 */
export function chooseExerciseType(
  item: Item,
  attemptNumber: number,
  options?: {
    lastExerciseType?: ExerciseType | null;
    audioAvailable?: boolean;
    fsrsCardsByItemModality?: Record<string, { stabilityDays: number }>;
    stage?: string;
  }
): ExerciseType {
  const pieceType = classifyPieceType(item);
  const audioOk = options?.audioAvailable ?? isAudioAvailableForItem(item);
  const safeAttempt = Math.max(1, Math.floor(attemptNumber));

  let seq: ExerciseType[];
  if (pieceType === 'kanji') {
    seq = ['P3', 'P6', 'P1'];
  } else if (pieceType === 'kana') {
    seq = audioOk ? ['P4', 'P2'] : ['P4', 'P4'];
  } else if (pieceType === 'frase') {
    seq = ['P6', 'P5', 'P1'];
  } else if (item.kind === 'grammar') {
    const configuredGrammar = (
      reviewPolicy as { grammarExerciseSequence?: ExerciseType[] }
    ).grammarExerciseSequence;
    seq =
      Array.isArray(configuredGrammar) && configuredGrammar.length > 0
        ? configuredGrammar
        : ['P6', 'P5', 'P1'];
  } else {
    // 'palabra'
    if (!audioOk) {
      if (item.kanjiExposure?.char && item.stage !== 'Fundamentos') {
        seq = ['P6', 'P3', 'P1'];
      } else if (item.contextSentence && item.sentenceOrigin !== 'ninguna') {
        seq = ['P6', 'P1', 'P5'];
      } else {
        seq = ['P6', 'P1'];
      }
    } else {
      const configured = reviewPolicy.wordExerciseSequence as ExerciseType[] | undefined;
      seq =
        Array.isArray(configured) && configured.length > 0
          ? configured
          : ['P6', 'P1', 'P6', 'P2'];
    }
  }

  if (options?.fsrsCardsByItemModality) {
    const cardsMap = options.fsrsCardsByItemModality;
    const targetStage = options.stage ?? item.stage;
    const modalityForExercise = (ex: ExerciseType): FsrsModalityKey => {
      if (ex === 'P1') return 'production';
      if (ex === 'P2') return 'listening';
      if (ex === 'P5') return 'grammar-cloze';
      if (ex === 'P3') return 'kanji-reading';
      if (ex === 'P4') return 'kana-reading';
      return 'reading-meaning';
    };
    const unlockedSeq = seq.filter((ex) =>
      isDerivedModalityUnlockedForItem({
        itemId: item.id,
        targetModality: modalityForExercise(ex),
        fsrsCardsByItemModality: cardsMap,
        stage: targetStage
      })
    );
    if (unlockedSeq.length > 0) {
      seq = unlockedSeq;
    } else {
      const fallback: ExerciseType =
        pieceType === 'kana' ? 'P4' : pieceType === 'kanji' ? 'P3' : 'P6';
      seq = [fallback];
    }
  }

  const candidateIndex = (safeAttempt - 1) % seq.length;
  let chosen = seq[candidateIndex]!;

  if (
    options?.lastExerciseType &&
    chosen === options.lastExerciseType &&
    new Set(seq).size > 1
  ) {
    const nextAlt = seq
      .slice(candidateIndex + 1)
      .concat(seq.slice(0, candidateIndex + 1))
      .find((t) => t !== options.lastExerciseType);
    if (nextAlt) {
      chosen = nextAlt;
    }
  }

  return chosen;
}

export interface BuildExerciseOptions {
  lastExerciseType?: ExerciseType | null;
  audioAvailable?: boolean;
  forceExerciseType?: ExerciseType;
  preferredType?: ExerciseType;
  exerciseSlotNumber?: number;
  fsrsCardsByItemModality?: Record<string, { stabilityDays: number }>;
  stage?: string;
}

/**
 * Construye el descriptor completo del ejercicio para un ítem y número de intento,
 * verificando el invariante 1.1 (la pista nunca contiene la respuesta).
 */
export function buildExerciseForItem(
  item: Item,
  attemptNumberOrOptions: number | BuildExerciseOptions = 1,
  optionsArg?: BuildExerciseOptions
): GeneratedExercise {
  const attemptNumber =
    typeof attemptNumberOrOptions === 'number'
      ? attemptNumberOrOptions
      : attemptNumberOrOptions.exerciseSlotNumber ?? 1;
  const options =
    typeof attemptNumberOrOptions === 'number'
      ? optionsArg
      : attemptNumberOrOptions;
  const pieceType = classifyPieceType(item);
  const exerciseType =
    options?.forceExerciseType ??
    options?.preferredType ??
    chooseExerciseType(item, attemptNumber, options);
  const audioPolicy = buildAudioPolicyForExerciseType(exerciseType);
  const orthographyWarnings = item.orthographyWarnings;

  if (exerciseType === 'P4') {
    // P4: kana → sonido (romaji, conversión DESACTIVADA)
    const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
      item,
      'P4',
      'romaji'
    );
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P4',
      cueKind: 'kana',
      expectedScript: 'romaji',
      conversionOn: false,
      badgeLabelEs: 'Reconocimiento · Kana → Sonido',
      scriptBadgeEs: buildScriptBadge('romaji', false),
      cuePrimaryText: item.jp,
      cuePrimaryIsJp: true,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe el sonido en romaji (letras latinas)',
      placeholderEs: 'Tu respuesta',
      expectedAnswer,
      acceptedAnswers,
      audioPolicy,
      orthographyWarnings
    };
  }

  if (exerciseType === 'P3') {
    // P3: kanji → lectura en kana (conversión ACTIVA)
    const kanjiCue = item.kanjiExposure?.char ?? item.jp;
    const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
      item,
      'P3',
      'kana'
    );
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P3',
      cueKind: 'kanji',
      expectedScript: 'kana',
      conversionOn: true,
      badgeLabelEs: 'Lectura kanji · Kanji → Kana',
      scriptBadgeEs: buildScriptBadge('kana', true),
      cuePrimaryText: kanjiCue,
      cuePrimaryIsJp: true,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe la lectura en hiragana (kana)',
      placeholderEs: 'Tu respuesta',
      expectedAnswer,
      acceptedAnswers,
      audioPolicy,
      orthographyWarnings
    };
  }

  if (exerciseType === 'P2') {
    // P2: audio → japonés (dictado, sin texto japonés ni significado)
    const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
      item,
      'P2',
      'kana'
    );
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P2',
      cueKind: 'audio',
      expectedScript: 'kana',
      conversionOn: true,
      badgeLabelEs: 'Dictado · Audio → Japonés',
      scriptBadgeEs: buildScriptBadge('kana', true),
      cuePrimaryText: 'Escucha el audio y escribe en japonés',
      cuePrimaryIsJp: false,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe en hiragana',
      placeholderEs: 'Tu respuesta',
      expectedAnswer,
      acceptedAnswers,
      audioPolicy,
      orthographyWarnings
    };
  }

  if (exerciseType === 'P6') {
    // P6: japonés → significado en español (lectura comprensiva, conversión DESACTIVADA, audio solo al confirmar)
    const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
      item,
      'P6',
      'spanish'
    );
    const cueJp = (item.jp || item.reading).trim();
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P6',
      cueKind: 'jp_meaning',
      expectedScript: 'spanish',
      conversionOn: false,
      badgeLabelEs: 'Lectura · Japonés → Español',
      scriptBadgeEs: buildScriptBadge('spanish', false),
      cuePrimaryText: cueJp,
      cuePrimaryIsJp: true,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe el significado en español',
      placeholderEs: 'Tu respuesta',
      expectedAnswer,
      acceptedAnswers,
      audioPolicy,
      orthographyWarnings
    };
  }

  if (exerciseType === 'P5') {
    // P5: frase con hueco → escribir la palabra que falta en kana
    const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
      item,
      'P5',
      'kana'
    );
    const { clozeJp, translationEs } = buildClozeSentenceForItem(
      item,
      acceptedAnswers,
      attemptNumber
    );
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P5',
      cueKind: 'cloze',
      expectedScript: 'kana',
      conversionOn: true,
      badgeLabelEs: 'Contexto · Frase con hueco',
      scriptBadgeEs: buildScriptBadge('kana', true),
      cuePrimaryText: clozeJp,
      cuePrimaryIsJp: true,
      cueSecondaryText: translationEs,
      inputInstructionEs:
        item.kind === 'grammar'
          ? 'Escribe el conector que falta en hiragana'
          : 'Escribe la palabra que falta en hiragana (kana)',
      placeholderEs: 'Tu respuesta',
      expectedAnswer,
      acceptedAnswers,
      audioPolicy,
      orthographyWarnings
    };
  }

  // P1: significado → japonés (kana, conversión ACTIVA)
  const meaningCue = buildSpanishMeaningCue(item);
  const { expectedAnswer, acceptedAnswers } = buildAcceptedAnswers(
    item,
    'P1',
    'kana'
  );
  return {
    itemId: item.id,
    pieceType,
    exerciseType: 'P1',
    cueKind: 'meaning',
    expectedScript: 'kana',
    conversionOn: true,
    badgeLabelEs: 'Escritura · Español → Japonés',
    scriptBadgeEs: buildScriptBadge('kana', true),
    cuePrimaryText: meaningCue,
    cuePrimaryIsJp: false,
    cueSecondaryText: null,
    inputInstructionEs: 'Escribe en hiragana',
    placeholderEs: 'Tu respuesta',
    expectedAnswer,
    acceptedAnswers,
    audioPolicy,
    orthographyWarnings
  };
}

/**
 * Extrae el significado limpio de un ítem sin comillas angulares editoriales.
 */
export function cleanItemMeaningEs(item: Pick<Item, 'meaning' | 'romaji'>): string {
  return cleanDisplayEs(item.meaning ?? item.romaji);
}

/**
 * Filtra y deduplica sinónimos en español (solo cuando el ejercicio espera español),
 * colapsando variantes equivalentes sin tilde (ej. "oír" y "oir") y excluyendo la respuesta principal.
 */
export function filterDistinctSpanishSynonyms(
  acceptedMeanings: readonly string[] | undefined,
  expectedDisplay: string,
  expectedScript: ExpectedScript
): string[] {
  if (expectedScript !== 'spanish' || !acceptedMeanings?.length) {
    return [];
  }
  const seen = new Set<string>([normalizeForSpanishEvaluation(expectedDisplay)]);
  const out: string[] = [];
  for (const raw of acceptedMeanings) {
    const cleaned = cleanDisplayEs(raw);
    if (!cleaned) continue;
    const key = normalizeForSpanishEvaluation(cleaned);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= 3) break;
  }
  return out;
}

/**
 * Detecta en vivo (sin bloquear escritura ni comprobar aún) si el usuario está escribiendo
 * en un idioma/sistema distinto al esperado por el ejercicio (ej. romaji literal o kana en P6 español).
 */
export function detectInputModeMismatchHint(
  rawInput: string,
  item: Item,
  exercise: Pick<GeneratedExercise, 'expectedScript' | 'conversionOn'>
): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const hasJapaneseChars = /[\u3040-\u30ff\u4e00-\u9faf]/.test(trimmed);
  if (hasJapaneseChars) {
    if (exercise.expectedScript === 'spanish') {
      return 'Aquí va el significado en español, no japonés.';
    }
    if (exercise.expectedScript === 'romaji') {
      return `Aquí va el sonido en letras latinas (romaji), ej. ${item.romaji}.`;
    }
  }

  if (exercise.expectedScript === 'spanish') {
    const norm = trimmed.toLowerCase();
    const romajiTargets = [item.romaji, ...(item.acceptedRomaji ?? [])]
      .filter(Boolean)
      .map((r) => r.trim().toLowerCase());
    if (romajiTargets.includes(norm)) {
      return `${trimmed} es la lectura en romaji; escribe su significado en español.`;
    }
  }

  return null;
}

/**
 * Aplica o desactiva la conversión romaji → kana según el ejercicio activo (Parte 1.3 P4):
 * la conversión se activa SOLO cuando expectedScript === 'kana' y conversionOn === true.
 */
export function applyExerciseInputConversion(
  rawInput: string,
  exercise: Pick<GeneratedExercise, 'expectedScript' | 'conversionOn'>
): string {
  if (!exercise.conversionOn || exercise.expectedScript !== 'kana') {
    return rawInput;
  }
  return convertRomajiIncremental(rawInput, 'hiragana').value;
}

/**
 * Finaliza el texto escrito por el usuario al enviar la respuesta según expectedScript.
 */
export function finalizeExerciseInput(
  rawInput: string,
  exercise: Pick<GeneratedExercise, 'expectedScript' | 'conversionOn'>
): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (!exercise.conversionOn || exercise.expectedScript !== 'kana') {
    return trimmed.toLowerCase();
  }
  return finalizeConvertedInput(trimmed, 'hiragana');
}

/**
 * Evalúa si la respuesta escrita por el usuario es válida para el ejercicio generado.
 * Conserva duración larga «ー» y sokuon «っ/ッ» en japonés; tolera tildes/artículos en español (P6).
 */
export function evaluateExerciseResponse(
  rawInput: string,
  exercise: GeneratedExercise
): {
  correct: boolean;
  finalCandidate: string;
  expectedDisplay: string;
  orthographyCorrectionEs?: string;
  matchedVariantNoteEs?: string;
} {
  const finalCandidate = finalizeExerciseInput(rawInput, exercise);
  if (exercise.expectedScript === 'spanish') {
    const normEs = normalizeForSpanishEvaluation(finalCandidate);
    if (!normEs) {
      return {
        correct: false,
        finalCandidate: '',
        expectedDisplay: exercise.expectedAnswer
      };
    }
    const normEsNoArt = stripLeadingSpanishArticle(normEs);
    const primaryEs = normalizeForSpanishEvaluation(exercise.expectedAnswer);

    const matchedEs = exercise.acceptedAnswers.find((ans) => {
      const target = normalizeForSpanishEvaluation(ans);
      return (
        target === normEs ||
        stripLeadingSpanishArticle(target) === normEsNoArt
      );
    });

    if (matchedEs) {
      const matchedVariantNoteEs =
        normEs !== primaryEs
          ? `También válido como sinónimo aceptado (estándar: ${exercise.expectedAnswer}).`
          : undefined;
      return {
        correct: true,
        finalCandidate,
        expectedDisplay: exercise.expectedAnswer,
        matchedVariantNoteEs
      };
    }

    return {
      correct: false,
      finalCandidate,
      expectedDisplay: exercise.expectedAnswer
    };
  }

  const normCandidate = normalizeForAnswerEvaluation(finalCandidate);
  if (!normCandidate) {
    return {
      correct: false,
      finalCandidate: '',
      expectedDisplay: exercise.expectedAnswer
    };
  }

  const matchedAnswer = exercise.acceptedAnswers.find(
    (ans) => normalizeForAnswerEvaluation(ans) === normCandidate
  );

  if (matchedAnswer) {
    const primaryNorm = normalizeForAnswerEvaluation(exercise.expectedAnswer);
    const matchedVariantNoteEs =
      normCandidate !== primaryNorm
        ? `También válido como variante aceptada (estándar: ${exercise.expectedAnswer}).`
        : undefined;
    return {
      correct: true,
      finalCandidate,
      expectedDisplay: exercise.expectedAnswer,
      matchedVariantNoteEs
    };
  }

  // 1. Advertencia ortográfica declarada en catálogo (ej. partículas は vs わ)
  const declaredWarning = exercise.orthographyWarnings?.find(
    (w) => normalizeForAnswerEvaluation(w.wrongCandidate) === normCandidate
  );
  if (declaredWarning) {
    return {
      correct: false,
      finalCandidate,
      expectedDisplay: exercise.expectedAnswer,
      orthographyCorrectionEs: declaredWarning.messageEs
    };
  }

  // 2. Detectar omisión o exceso de prolongador vocálico «ー»
  const candidateNoChoon = normalizeForCopyCheck(finalCandidate);
  const hasChoonMismatch = exercise.acceptedAnswers.some(
    (ans) =>
      (ans.includes('ー') || finalCandidate.includes('ー')) &&
      normalizeForCopyCheck(ans) === candidateNoChoon
  );
  if (hasChoonMismatch) {
    return {
      correct: false,
      finalCandidate,
      expectedDisplay: exercise.expectedAnswer,
      orthographyCorrectionEs:
        'Falta o sobra el prolongador de vocal larga ー (cambia la duración y el significado).'
    };
  }

  // 3. Detectar confusión entre sokuon pequeño (っ/ッ) y grande (つ/ツ)
  const normSokuon = (txt: string) =>
    normalizeForAnswerEvaluation(txt).replace(/[つツっッ]/g, 'っ');
  const candidateSokuon = normSokuon(finalCandidate);
  const hasSokuonMismatch = exercise.acceptedAnswers.some(
    (ans) => /[っッ]/.test(ans) && normSokuon(ans) === candidateSokuon
  );
  if (hasSokuonMismatch) {
    return {
      correct: false,
      finalCandidate,
      expectedDisplay: exercise.expectedAnswer,
      orthographyCorrectionEs:
        'Atención a la consonante doble: escribe っ / ッ pequeña (duplica la consonante siguiente en teclado, ej. tt o kk).'
    };
  }

  return {
    correct: false,
    finalCandidate,
    expectedDisplay: exercise.expectedAnswer
  };
}
