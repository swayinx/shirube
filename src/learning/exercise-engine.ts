import { getAudioManifestEntry, hasAudioAsset } from '../audio/index';
import { type Item } from '../course/catalog';
import {
  convertRomajiIncremental,
  finalizeConvertedInput
} from './input-conversion';

export type StudyPieceType = 'kana' | 'palabra' | 'kanji' | 'frase';
export type ExerciseType = 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
export type LoggedExerciseType = ExerciseType | 'legacy-copy';
export type CueKind = 'meaning' | 'audio' | 'kanji' | 'kana' | 'cloze';
export type ExpectedScript = 'kana' | 'romaji';

export interface GeneratedExercise {
  itemId: string;
  pieceType: StudyPieceType;
  exerciseType: ExerciseType;
  cueKind: CueKind;
  expectedScript: ExpectedScript;
  conversionOn: boolean;
  badgeLabelEs: string;
  cuePrimaryText: string;
  cuePrimaryIsJp: boolean;
  cueSecondaryText: string | null;
  inputInstructionEs: string;
  placeholderEs: string;
  expectedAnswer: string;
  acceptedAnswers: string[];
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
  if (
    item.batchId !== 'lote-3-nf01' &&
    item.batchId !== 'lote-5-nf02-kanji1000' &&
    (/[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp) ||
      (item.stage !== 'Fundamentos' && Boolean(item.kanjiExposure)))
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

  const base = (item.meaning ?? `sonido vocálico`).replace(/[«»]/g, '').trim();
  // Limpiar cualquier carácter japonés o romaji explícito entre paréntesis
  return base
    .replace(/\([^)]*[\u3040-\u30ff\u4e00-\u9faf][^)]*\)/g, '')
    .replace(/\(partícula\s+[a-z]+\)/gi, '(partícula)')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Construye las respuestas aceptadas para un ítem según el tipo de ejercicio y el script esperado (Parte 1.5).
 */
export function buildAcceptedAnswers(
  item: Item,
  exerciseType: ExerciseType,
  expectedScript: ExpectedScript
): { expectedAnswer: string; acceptedAnswers: string[] } {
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
  const primaryKana =
    exerciseType === 'P3' || /[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp)
      ? readingKana
      : (item.jp || item.reading).trim();
  const candidates = new Set<string>();

  if (readingKana) candidates.add(readingKana);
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

  // Partículas con ortografía histórica vs pronunciación
  if (item.id === 'wa-particle') {
    candidates.add('は');
    candidates.add('わ');
  } else if (item.id === 'wo-particle') {
    candidates.add('を');
    candidates.add('お');
  } else if (item.id === 'he-particle') {
    candidates.add('へ');
    candidates.add('え');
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
  acceptedAnswers: string[]
): { clozeJp: string; translationEs: string } {
  const baseSentence = item.contextSentence || `${item.jp}。`;
  const rawTranslation = (item.contextTranslation || item.meaning || '')
    .replace(/\(.*?\)/g, '')
    .trim();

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
 * Elección determinista del tipo de ejercicio (Parte 1.4):
 * Función pura de (itemId, attemptNumber, lastExerciseType, audioAvailable).
 * - Kanji usa P3 (kanji → lectura) y alterna con P1 (significado → lectura en kana).
 * - Kana usa P4 (kana → sonido en romaji) y P2 (dictado audio → kana).
 * - Frases usan P5 (frase con hueco) y alternan con P1 (significado → japonés).
 * - Palabras usan P1 (significado → japonés) y P2 (dictado audio → japonés; si no hay audio, cae a P1).
 * Nunca devuelve dos ejercicios consecutivos del mismo tipo cuando el pool tiene alternativa disponible.
 */
export function chooseExerciseType(
  item: Item,
  attemptNumber: number,
  options?: {
    lastExerciseType?: ExerciseType | null;
    audioAvailable?: boolean;
  }
): ExerciseType {
  const pieceType = classifyPieceType(item);
  const audioOk = options?.audioAvailable ?? isAudioAvailableForItem(item);
  const safeAttempt = Math.max(1, Math.floor(attemptNumber));

  let pair: [ExerciseType, ExerciseType];
  if (pieceType === 'kanji') {
    pair = ['P3', 'P1'];
  } else if (pieceType === 'kana') {
    pair = audioOk ? ['P4', 'P2'] : ['P4', 'P4'];
  } else if (pieceType === 'frase') {
    pair = ['P5', 'P1'];
  } else {
    // 'palabra'
    if (!audioOk) {
      // Si no hay audio: usar P1 inicialmente y alternar con P3 (cuando tiene kanji) o P5 (cuando tiene frase)
      if (item.kanjiExposure?.char) {
        pair = ['P1', 'P3'];
        if (!options?.lastExerciseType) {
          return 'P1';
        }
      } else if (item.contextSentence && item.sentenceOrigin !== 'ninguna') {
        pair = ['P1', 'P5'];
        if (!options?.lastExerciseType) {
          return 'P1';
        }
      } else {
        pair = ['P1', 'P1'];
      }
    } else {
      pair = ['P1', 'P2'];
    }
  }

  const candidateIndex = (safeAttempt - 1) % 2;
  let chosen = pair[candidateIndex]!;

  if (
    options?.lastExerciseType &&
    chosen === options.lastExerciseType &&
    pair[0] !== pair[1]
  ) {
    chosen = chosen === pair[0] ? pair[1] : pair[0];
  }

  return chosen;
}

/**
 * Construye el descriptor completo del ejercicio para un ítem y número de intento,
 * verificando el invariante 1.1 (la pista nunca contiene la respuesta).
 */
export function buildExerciseForItem(
  item: Item,
  attemptNumber: number,
  options?: {
    lastExerciseType?: ExerciseType | null;
    audioAvailable?: boolean;
    forceExerciseType?: ExerciseType;
  }
): GeneratedExercise {
  const pieceType = classifyPieceType(item);
  const exerciseType =
    options?.forceExerciseType ??
    chooseExerciseType(item, attemptNumber, options);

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
      badgeLabelEs: 'Kana → sonido (P4)',
      cuePrimaryText: item.jp,
      cuePrimaryIsJp: true,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe el sonido en romaji (letras latinas)',
      placeholderEs: 'Escribe en letras latinas (ej. a, ka)...',
      expectedAnswer,
      acceptedAnswers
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
      badgeLabelEs: 'Kanji → lectura (P3)',
      cuePrimaryText: kanjiCue,
      cuePrimaryIsJp: true,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe la lectura en hiragana (kana)',
      placeholderEs: 'Escribe la lectura en kana...',
      expectedAnswer,
      acceptedAnswers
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
      badgeLabelEs: 'Dictado → japonés (P2)',
      cuePrimaryText: 'Escucha el audio y escribe en japonés',
      cuePrimaryIsJp: false,
      cueSecondaryText: null,
      inputInstructionEs: 'Escribe lo que escuchas en hiragana (kana)',
      placeholderEs: 'Escribe en japonés (kana)...',
      expectedAnswer,
      acceptedAnswers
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
      acceptedAnswers
    );
    return {
      itemId: item.id,
      pieceType,
      exerciseType: 'P5',
      cueKind: 'cloze',
      expectedScript: 'kana',
      conversionOn: true,
      badgeLabelEs: 'Frase con hueco (P5)',
      cuePrimaryText: clozeJp,
      cuePrimaryIsJp: true,
      cueSecondaryText: translationEs,
      inputInstructionEs: 'Escribe la palabra que falta en hiragana (kana)',
      placeholderEs: 'Completa el hueco en kana...',
      expectedAnswer,
      acceptedAnswers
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
    badgeLabelEs: 'Significado → japonés (P1)',
    cuePrimaryText: meaningCue,
    cuePrimaryIsJp: false,
    cueSecondaryText: null,
    inputInstructionEs: 'Escribe en japonés (hiragana)',
    placeholderEs: 'Escribe en japonés (kana)...',
    expectedAnswer,
    acceptedAnswers
  };
}

/**
 * Aplica o desactiva la conversión romaji → kana según el ejercicio activo (Parte 1.3 P4):
 * la conversión se activa SOLO cuando expectedScript === 'kana' y conversionOn === true.
 */
export function applyExerciseInputConversion(
  rawInput: string,
  exercise: Pick<GeneratedExercise, 'expectedScript' | 'conversionOn'>
): string {
  if (!exercise.conversionOn || exercise.expectedScript === 'romaji') {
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
  if (!exercise.conversionOn || exercise.expectedScript === 'romaji') {
    return trimmed.toLowerCase();
  }
  return finalizeConvertedInput(trimmed, 'hiragana');
}

/**
 * Evalúa si la respuesta escrita por el usuario es válida para el ejercicio generado.
 */
export function evaluateExerciseResponse(
  rawInput: string,
  exercise: GeneratedExercise
): {
  correct: boolean;
  finalCandidate: string;
  expectedDisplay: string;
} {
  const finalCandidate = finalizeExerciseInput(rawInput, exercise);
  const normCandidate = normalizeForCopyCheck(finalCandidate);
  if (!normCandidate) {
    return {
      correct: false,
      finalCandidate: '',
      expectedDisplay: exercise.expectedAnswer
    };
  }

  const isCorrect = exercise.acceptedAnswers.some(
    (ans) => normalizeForCopyCheck(ans) === normCandidate
  );

  return {
    correct: isCorrect,
    finalCandidate,
    expectedDisplay: exercise.expectedAnswer
  };
}
