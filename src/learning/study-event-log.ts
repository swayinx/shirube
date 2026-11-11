import { createEmptyCard, fsrs, generatorParameters, Rating, type Card } from 'ts-fsrs';
import { itemFor, items, lessons, type Item, type Lesson, type StageId } from '../course/catalog';
import reviewPolicy from '../course/review-policy.json';
import { buildReviewQueue } from '../course/reviews';
import { freshSession, type Attempt, type PresentationRecord, type Session } from '../course/session';
import {
  applyExerciseInputConversion,
  buildAcceptedAnswers,
  buildClozeSentenceForItem,
  buildExerciseForItem,
  buildSpanishMeaningCue,
  chooseExerciseType,
  classifyPieceType,
  doesCueContainAnswer,
  evaluateExerciseResponse,
  finalizeExerciseInput,
  isAudioAvailableForItem,
  normalizeForCopyCheck,
  type CueKind,
  type ExerciseType,
  type ExpectedScript,
  type GeneratedExercise,
  type LoggedExerciseType,
  type StudyPieceType
} from './exercise-engine';
import { resolveDefaultProfileId } from './profile-store';

export { resolveDefaultProfileId };

export {
  applyExerciseInputConversion,
  buildAcceptedAnswers,
  buildClozeSentenceForItem,
  buildExerciseForItem,
  buildSpanishMeaningCue,
  chooseExerciseType,
  classifyPieceType,
  doesCueContainAnswer,
  evaluateExerciseResponse,
  finalizeExerciseInput,
  isAudioAvailableForItem,
  normalizeForCopyCheck,
  type CueKind,
  type ExerciseType,
  type ExpectedScript,
  type GeneratedExercise,
  type LoggedExerciseType,
  type StudyPieceType
};

export const STUDY_LOG_SCHEMA_VERSION = 1 as const;
export const CURRENT_POLICY_VERSION = reviewPolicy.version || 'shirube-review-policy-v4';
const IDB_DATABASE_NAME = 'shirube_event_log_db_v1';
const IDB_STORE_NAME = 'events';

export type StudyPhaseKind = 'teaching' | 'practice' | 'review';
export type DerivedFsrsRating = 'Again' | 'Hard' | 'Good' | 'Easy';

const VALID_EXERCISE_TYPES = new Set<string>(['P1', 'P2', 'P3', 'P4', 'P5']);

export interface StudyAttemptEvent {
  id: string;
  kind: 'attempt';
  schemaVersion: typeof STUDY_LOG_SCHEMA_VERSION;
  profileId: string;
  itemId: string;
  pieceType: StudyPieceType;
  lessonId: string;
  phase: StudyPhaseKind;
  at: string;
  rawGiven: string;
  normalizedGiven: string;
  expected: string;
  correct: boolean;
  usedReveal: boolean;
  attemptNumber: number;
  derivedRating: DerivedFsrsRating;
  confusedWithItemId: string | null;
  /** Metadatos del ejercicio (Parte 2) */
  exerciseType?: LoggedExerciseType;
  cueKind?: CueKind;
  expectedScript?: ExpectedScript;
  conversionOn?: boolean;
  /** Hechos crudos de latencia y contexto (Parte 4.1 — nunca se muestran al usuario) */
  msHastaPrimeraTecla?: number | null;
  msEscritura?: number | null;
  pestañaOcultaDurante?: boolean;
  versionPolitica?: string;
  isSecondAttemptInCard?: boolean;
}

export interface StudyExposureEvent {
  id: string;
  kind: 'exposure';
  schemaVersion: typeof STUDY_LOG_SCHEMA_VERSION;
  profileId: string;
  itemId: string;
  pieceType: StudyPieceType;
  lessonId: string;
  phase?: 'teaching';
  at: string;
  versionPolitica?: string;
}

export interface StudySessionLifecycleEvent {
  id: string;
  kind: 'session_lifecycle';
  schemaVersion: typeof STUDY_LOG_SCHEMA_VERSION;
  profileId: string;
  lessonId: string;
  action: 'start' | 'complete' | 'exit_midway';
  cardsCompleted: number;
  totalCardsPlanned: number;
  at: string;
}

export type StudyLogEvent =
  | StudyAttemptEvent
  | StudyExposureEvent
  | StudySessionLifecycleEvent;

export interface ReplayedFsrsCardState {
  itemId: string;
  stabilityDays: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastRating: DerivedFsrsRating;
  lastReviewIso: string;
  dueIso: string;
}

export interface WeakPointEntry {
  itemId: string;
  item: Item;
  stage: StageId;
  themeTitleEs: string;
  lessonId: string;
  reasonKind: 'confusion' | 'repeated_again';
  reasonLabelEs: string;
  confusedWithItemId: string | null;
  confusedWithItem: Item | null;
  contrastLinesEs: string[];
  againCountInWindow: number;
  confusionCount: number;
}

export interface AdaptiveDeckCard {
  key: string;
  item: Item;
  lessonId: string;
  stage: StageId;
  themeTitleEs: string;
  phase: 'teaching' | 'practice' | 'review';
  badgeLabel: 'Kana' | 'Palabra' | 'Kanji' | 'Frase';
  isUntaughtKanji: boolean;
  reason: 'punto_debil' | 'repaso' | 'nuevo';
  reasonLabelEs: string;
  weakPointInfo?: WeakPointEntry;
  requiresPreStudyContrast?: boolean;
  requeuedCount?: number;
  /** Orden de ejercicio dentro de la tanda para alternar tipos sin repetir */
  exerciseSlotNumber?: number;
}

export interface ReplayedStudyState {
  session: Session;
  fsrsCards: Record<string, ReplayedFsrsCardState>;
  attemptCountsByItem: Record<string, number>;
  lastExerciseByItem: Record<string, ExerciseType>;
  exposedItemIds: Record<string, boolean>;
  lastConfusedByItem: Record<string, string>;
  weakPoints: WeakPointEntry[];
  validLatenciesByType: Record<StudyPieceType, number[]>;
  validLatenciesByExercise: Record<string, number[]>;
}

export interface ExportedStudyLogPayload {
  format: 'shirube-append-log';
  schemaVersion: typeof STUDY_LOG_SCHEMA_VERSION;
  exportedAt: string;
  profileId: string;
  eventsCount: number;
  events: StudyLogEvent[];
}

const scheduler = fsrs(
  generatorParameters({
    request_retention: reviewPolicy.fsrsRequestRetention,
    maximum_interval: reviewPolicy.maximumIntervalDays,
    enable_fuzz: false,
    enable_short_term: true
  })
);

/**
 * Clasifica si un evento de intento es un evento antiguo de copia ('legacy-copy').
 * Parte 2: los eventos anteriores sin exerciseType P1-P5 (o marcados legacy-copy)
 * se etiquetan como 'legacy-copy' y no cuentan para memoria ni confianza al reproducir.
 */
export function isLegacyCopyAttempt(ev: StudyAttemptEvent): boolean {
  if (ev.exerciseType === 'legacy-copy') return true;
  if (!ev.exerciseType || !VALID_EXERCISE_TYPES.has(ev.exerciseType)) {
    return true;
  }
  return false;
}

/**
 * Normaliza un evento leído de almacenamiento o importado para asegurar que los intentos
 * antiguos sin exerciseType P1-P5 queden explícitamente marcados con exerciseType = 'legacy-copy'.
 */
export function normalizeStoredStudyEvent(ev: StudyLogEvent): StudyLogEvent {
  const defaultProfileId = resolveDefaultProfileId();
  const canonicalProfileId =
    !ev.profileId || ev.profileId === 'default'
      ? defaultProfileId
      : ev.profileId;

  if (ev.kind === 'attempt' && isLegacyCopyAttempt(ev)) {
    return {
      ...ev,
      profileId: canonicalProfileId,
      exerciseType: 'legacy-copy'
    };
  }
  if (ev.profileId !== canonicalProfileId) {
    return {
      ...ev,
      profileId: canonicalProfileId
    };
  }
  return ev;
}

export function latencyBucketKey(
  pieceType: StudyPieceType,
  exerciseType: ExerciseType
): string {
  return `${pieceType}:${exerciseType}`;
}

/**
 * Descarta la latencia (guarda null) si la pestaña estuvo oculta durante la ficha
 * o si supera el umbral máximo (20 000 ms = 20 s). Parte 4.1.
 */
export function sanitizeAttemptLatencies(
  msHastaPrimeraTecla: number | null | undefined,
  msEscritura: number | null | undefined,
  pestañaOcultaDurante: boolean | undefined,
  maxValidMs: number = reviewPolicy.maxValidLatencyMs
): {
  msHastaPrimeraTecla: number | null;
  msEscritura: number | null;
  totalValidLatencyMs: number | null;
} {
  if (
    pestañaOcultaDurante ||
    msHastaPrimeraTecla == null ||
    msHastaPrimeraTecla < 0 ||
    !Number.isFinite(msHastaPrimeraTecla)
  ) {
    return {
      msHastaPrimeraTecla: null,
      msEscritura: null,
      totalValidLatencyMs: null
    };
  }
  const safeWrite =
    msEscritura != null && msEscritura >= 0 && Number.isFinite(msEscritura)
      ? Math.round(msEscritura)
      : 0;
  const safeFirst = Math.round(msHastaPrimeraTecla);
  const total = safeFirst + safeWrite;

  if (safeFirst > maxValidMs || total > maxValidMs) {
    return {
      msHastaPrimeraTecla: null,
      msEscritura: null,
      totalValidLatencyMs: null
    };
  }

  return {
    msHastaPrimeraTecla: safeFirst,
    msEscritura: safeWrite,
    totalValidLatencyMs: total
  };
}

export function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Calificación determinista versionada (Parte 2):
 * - Again: fallo (!correct).
 * - Hard: acierto con "Ver respuesta" (usedReveal) o acierto en el segundo intento (isSecondAttemptInCard).
 * - Easy: acierto sin ayuda con latencia válida <= 0,6 × mediana personal de las últimas 20 latencias
 *   válidas del par (pieceType, exerciseType), y con al menos 5 muestras válidas previas.
 * - Good: cualquier otro acierto sin ayuda. Lo lento NUNCA baja la calificación.
 */
export function deriveVersionedAttemptRating(params: {
  correct: boolean;
  usedReveal: boolean;
  isSecondAttemptInCard?: boolean;
  totalValidLatencyMs?: number | null;
  priorValidLatenciesForType?: number[];
  versionPolitica?: string;
}): DerivedFsrsRating {
  const {
    correct,
    usedReveal,
    isSecondAttemptInCard = false,
    totalValidLatencyMs = null,
    priorValidLatenciesForType = [],
    versionPolitica = CURRENT_POLICY_VERSION
  } = params;

  if (!correct) return 'Again';
  if (usedReveal || isSecondAttemptInCard) return 'Hard';

  if (versionPolitica === 'shirube-review-policy-v1') {
    return 'Good';
  }

  const windowSize = reviewPolicy.easyLatencyWindowSize ?? 20;
  const minSamples = reviewPolicy.easyMinValidSamples ?? 5;
  const multiplier = reviewPolicy.easyLatencyMedianMultiplier ?? 0.6;

  if (
    totalValidLatencyMs !== null &&
    totalValidLatencyMs > 0 &&
    priorValidLatenciesForType.length >= minSamples
  ) {
    const recentWindow = priorValidLatenciesForType.slice(-windowSize);
    const median = computeMedian(recentWindow);
    if (median !== null && totalValidLatencyMs <= median * multiplier) {
      return 'Easy';
    }
  }

  return 'Good';
}

export function deriveDeterministicRating(
  correct: boolean,
  usedReveal: boolean,
  isSecondAttemptInCard = false,
  totalValidLatencyMs: number | null = null,
  priorValidLatenciesForType: number[] = []
): DerivedFsrsRating {
  return deriveVersionedAttemptRating({
    correct,
    usedReveal,
    isSecondAttemptInCard,
    totalValidLatencyMs,
    priorValidLatenciesForType,
    versionPolitica: CURRENT_POLICY_VERSION
  });
}

function toTsFsrsRating(
  derived: DerivedFsrsRating
): Rating.Again | Rating.Hard | Rating.Good | Rating.Easy {
  if (derived === 'Again') return Rating.Again;
  if (derived === 'Hard') return Rating.Hard;
  if (derived === 'Easy') return Rating.Easy;
  return Rating.Good;
}

/**
 * Si la respuesta escrita en un fallo coincide con otro ítem conocido del catálogo
 * (por japonés, lectura, romaji o significado), devuelve el ID de ese ítem para reforzar la diferencia.
 */
export function detectConfusedItem(
  targetItemId: string,
  normalizedGiven: string
): string | null {
  const clean = normalizedGiven.trim().toLowerCase();
  if (!clean) return null;

  const targetItem = itemFor(targetItemId);
  if (targetItem) {
    const ownForms = [
      targetItem.jp.toLowerCase(),
      targetItem.reading.toLowerCase(),
      targetItem.romaji.toLowerCase(),
      (targetItem.meaning ?? '').replace(/[«»]/g, '').trim().toLowerCase(),
      ...(targetItem.acceptedKana ?? []).map((k) => k.toLowerCase()),
      ...(targetItem.acceptedRomaji ?? []).map((r) => r.toLowerCase())
    ].filter(Boolean);
    if (ownForms.includes(clean)) {
      return null;
    }
  }

  for (const candidate of items) {
    if (candidate.id === targetItemId) continue;
    const forms = [
      candidate.jp.toLowerCase(),
      candidate.reading.toLowerCase(),
      candidate.romaji.toLowerCase(),
      (candidate.meaning ?? '').replace(/[«»]/g, '').trim().toLowerCase()
    ].filter(Boolean);

    if (forms.includes(clean)) {
      return candidate.id;
    }
  }
  return null;
}

function extractContrastLinesFromCatalog(item: Item, confusedItem: Item | null): string[] {
  const lines: string[] = [];
  if (item.comparison) {
    lines.push(
      `${item.comparison.left.jp}: ${item.comparison.left.howToUseEs}`
    );
    lines.push(
      `${item.comparison.right.jp}: ${item.comparison.right.howToUseEs}`
    );
    return lines.slice(0, 2);
  }
  if (item.contrastNote) {
    lines.push(item.contrastNote);
  } else if (item.grammarNote) {
    lines.push(item.grammarNote);
  }
  if (confusedItem && confusedItem.contrastNote && lines.length < 2) {
    lines.push(confusedItem.contrastNote);
  }
  if (lines.length === 0) {
    lines.push(
      `${item.jp} (${item.romaji}): ${(item.meaning ?? item.romaji).replace(/[«»]/g, '')}.`
    );
  }
  return lines.slice(0, 2);
}

/**
 * Detecta puntos débiles de forma 100 % determinista ignorando eventos 'legacy-copy' y 'exposure':
 * - >= 3 Again en los últimos 6 intentos válidos del ítem, O
 * - >= 2 confusiones con el mismo ítem (confusedWithItemId).
 */
export function detectWeakPoints(events: StudyLogEvent[]): WeakPointEntry[] {
  const windowSize = reviewPolicy.weakPointRecentAttemptsWindow ?? 6;
  const minAgain = reviewPolicy.weakPointMinAgainCount ?? 3;
  const minConfusion = reviewPolicy.weakPointMinConfusionCount ?? 2;

  const attemptsByItem = new Map<string, StudyAttemptEvent[]>();
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));

  for (const ev of sorted) {
    if (ev.kind !== 'attempt') continue;
    if (isLegacyCopyAttempt(ev)) continue;
    const list = attemptsByItem.get(ev.itemId) ?? [];
    list.push(ev);
    attemptsByItem.set(ev.itemId, list);
  }

  const weakPoints: WeakPointEntry[] = [];

  for (const [itemId, itemAttempts] of attemptsByItem.entries()) {
    const item = itemFor(itemId);
    if (!item) continue;

    const recent = itemAttempts.slice(-windowSize);
    const againCountInWindow = recent.filter((a) => !a.correct).length;

    const trailingCleanStreak = (() => {
      let count = 0;
      for (let i = itemAttempts.length - 1; i >= 0; i--) {
        const att = itemAttempts[i]!;
        if (att.correct && !att.usedReveal && !att.isSecondAttemptInCard) {
          count++;
        } else {
          break;
        }
      }
      return count;
    })();

    if (trailingCleanStreak >= 3 && againCountInWindow < minAgain) {
      continue;
    }

    const confusionCounts = new Map<string, number>();
    for (const att of itemAttempts) {
      if (att.confusedWithItemId) {
        confusionCounts.set(
          att.confusedWithItemId,
          (confusionCounts.get(att.confusedWithItemId) ?? 0) + 1
        );
      }
    }

    let topConfusedId: string | null = null;
    let topConfusionCount = 0;
    for (const [cId, count] of confusionCounts.entries()) {
      if (count > topConfusionCount) {
        topConfusedId = cId;
        topConfusionCount = count;
      }
    }

    const isConfusionWeak = topConfusedId !== null && topConfusionCount >= minConfusion;
    const isAgainWeak = againCountInWindow >= minAgain;

    if (!isConfusionWeak && !isAgainWeak) continue;

    const lesson =
      lessons.find((l) => l.itemIds.includes(item.id)) ?? lessons[0]!;
    const fallbackContrastId =
      topConfusedId ??
      (item.comparison
        ? items.find(
            (cand) =>
              cand.id !== item.id &&
              (cand.jp === item.comparison?.right.jp || cand.jp === item.comparison?.left.jp)
          )?.id ?? null
        : null);
    const confusedItem = fallbackContrastId ? itemFor(fallbackContrastId) ?? null : null;

    const reasonLabelEs = isConfusionWeak && confusedItem
      ? `confundes ${item.jp} con ${confusedItem.jp}, ${topConfusionCount} veces`
      : `${againCountInWindow} fallos en los últimos ${recent.length} intentos`;

    weakPoints.push({
      itemId: item.id,
      item,
      stage: item.stage ?? lesson.stage ?? 'Fundamentos',
      themeTitleEs: lesson.title.replace(/\(.*?\)/g, '').trim(),
      lessonId: lesson.id,
      reasonKind: isConfusionWeak ? 'confusion' : 'repeated_again',
      reasonLabelEs,
      confusedWithItemId: confusedItem?.id ?? topConfusedId,
      confusedWithItem: confusedItem,
      contrastLinesEs: extractContrastLinesFromCatalog(item, confusedItem),
      againCountInWindow,
      confusionCount: topConfusionCount
    });
  }

  return weakPoints;
}

/**
 * Reencola una ficha que obtuvo Again más adelante en la misma tanda (tras 3–5 fichas, sin minutos).
 * Nunca crea una cola infinita (máximo 1 reencolado por ficha original en la tanda).
 */
export function requeueCardAfterAgain<
  T extends {
    key: string;
    requeuedCount?: number;
    requiresPreStudyContrast?: boolean;
    exerciseSlotNumber?: number;
  }
>(
  deck: T[],
  currentIndex: number,
  minGap: number = reviewPolicy.againRequeueMinGapCards ?? 3,
  maxGap: number = reviewPolicy.againRequeueMaxGapCards ?? 5
): T[] {
  const currentCard = deck[currentIndex];
  if (!currentCard) return deck;
  const alreadyRequeued = currentCard.requeuedCount ?? 0;
  if (alreadyRequeued >= 1) {
    return deck;
  }

  const remainingAfterCurrent = deck.length - (currentIndex + 1);
  const gap = Math.max(minGap, Math.min(maxGap, remainingAfterCurrent));
  const insertAt = Math.min(deck.length, currentIndex + 1 + gap);

  const clone: T = {
    ...currentCard,
    key: `${currentCard.key}-retry-${alreadyRequeued + 1}`,
    requeuedCount: alreadyRequeued + 1,
    requiresPreStudyContrast: false,
    exerciseSlotNumber: (currentCard.exerciseSlotNumber ?? 1) + 1
  };

  return [...deck.slice(0, insertAt), clone, ...deck.slice(insertAt)];
}

/**
 * Generador PRNG reproducible para barajado de tandas.
 */
export function createBatchRng(seed?: number): () => number {
  if (seed === undefined) {
    return () => Math.random();
  }
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s = 123456789;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Baraja una lista de tarjetas de práctica o repaso aplicando restricciones pedagógicas anti-inercia:
 * 1. Para listas de 2 o más ítems, el orden resultante nunca es idéntico al orden canónico ni a su inverso.
 * 2. Si se proporciona forbiddenFirstItemId (ej. el último ítem visto en la fase teaching o ronda previa),
 *    la primera tarjeta no puede ser de ese ítem (siempre que haya >= 2 ítems distintos).
 * 3. Se minimizan adyacencias canónicas consecutivas (evitar 'a' seguido inmediatamente de 'i', etc.).
 * 4. Si hay ítems repetidos, se evita que aparezcan consecutivamente.
 */
export function shufflePracticeCardsAntiSerial<T extends { item: Item }>(
  cards: T[],
  canonicalOrder: string[] = [],
  forbiddenFirstItemId?: string | null,
  rng: () => number = Math.random
): T[] {
  if (cards.length <= 1) return [...cards];

  const distinctItemIds = new Set(cards.map((c) => c.item.id));
  const hasMultipleItems = distinctItemIds.size > 1;
  const canonicalStr = canonicalOrder.join(',');
  const reverseCanonicalStr = [...canonicalOrder].reverse().join(',');

  const canonicalIndexMap = new Map<string, number>();
  canonicalOrder.forEach((id, idx) => canonicalIndexMap.set(id, idx));

  let bestShuffle: T[] = [...cards];
  let bestScore = -Infinity;

  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate = [...cards];
    for (let i = candidate.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidate[i]!;
      candidate[i] = candidate[j]!;
      candidate[j] = tmp;
    }

    let score = 0;

    // Restricción 1: Primera tarjeta no debe ser la prohibida
    if (hasMultipleItems && forbiddenFirstItemId && candidate[0]!.item.id === forbiddenFirstItemId) {
      score -= 500;
    }

    // Restricción 2: Evitar que dos tarjetas consecutivas tengan el mismo itemId
    for (let i = 0; i < candidate.length - 1; i++) {
      if (candidate[i]!.item.id === candidate[i + 1]!.item.id) {
        score -= 1000;
      }
    }

    // Restricción 3: No coincidir exactamente con el orden canónico ni con el inverso
    const candidateItemIdsStr = candidate.map((c) => c.item.id).join(',');
    if (distinctItemIds.size >= 3) {
      if (candidateItemIdsStr === canonicalStr) {
        score -= 2000;
      } else if (candidateItemIdsStr === reverseCanonicalStr) {
        score -= 1500;
      }
    }

    // Restricción 4: Penalizar bigramas canónicos adyacentes (ej. a seguido de i, o i seguido de u)
    for (let i = 0; i < candidate.length - 1; i++) {
      const idxA = canonicalIndexMap.get(candidate[i]!.item.id);
      const idxB = canonicalIndexMap.get(candidate[i + 1]!.item.id);
      if (idxA !== undefined && idxB !== undefined) {
        if (idxB === idxA + 1) {
          score -= 100;
        } else if (idxB === idxA - 1) {
          score -= 50;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestShuffle = candidate;
      if (score === 0) {
        break;
      }
    }
  }

  return bestShuffle;
}

/**
 * Construye la tanda adaptativa por bloque completo (sin cortes artificiales):
 * 1. Puntos débiles urgentes y repasos FSRS vencidos.
 * 2. Si la lección contiene ítems no expuestos (teaching):
 *    - Presentación en orden canónico exacto de lesson.itemIds (teaching, sin escribir).
 *    - Ronda 1 de recuperación práctica (practice, slot 1) con los N ítems completos en orden aleatorio restringido.
 *    - Ronda 2 de recuperación práctica (practice, slot 2) con los N ítems en un segundo orden aleatorio y modalidad alternada.
 *    - Total de ítems del paso cubiertos íntegramente (100% de la fila / paso sin truncar).
 * 3. Si todos los ítems ya fueron expuestos (modo repaso / práctica):
 *    - Los N ítems se barajan en orden aleatorio restringido (nunca en orden canónico).
 */
export interface BlockAssuranceSummary {
  isBlockAssured: boolean;
  assuredCount: number;
  totalCount: number;
  pendingItemIds: string[];
  itemStats: Record<string, { independentCleanHits: number; lastCorrect: boolean }>;
}

/**
 * Evalúa si todas las piezas de una lección están completamente aseguradas:
 * - Cada pieza debe tener al menos 2 aciertos independientes limpios (sin pistas ni corrección inmediata).
 * - El último intento de cada pieza debe ser correcto.
 */
export function evaluateBlockAssurance(
  attempts: { itemId: string; correct: boolean; assisted?: boolean; correction?: boolean }[],
  lessonItemIds: string[]
): BlockAssuranceSummary {
  const itemStats: Record<string, { independentCleanHits: number; lastCorrect: boolean }> = {};
  for (const id of lessonItemIds) {
    itemStats[id] = { independentCleanHits: 0, lastCorrect: false };
  }

  for (const att of attempts) {
    if (!itemStats[att.itemId]) continue;
    const isClean = att.correct && !att.assisted && !att.correction;
    if (isClean) {
      itemStats[att.itemId]!.independentCleanHits += 1;
    }
    itemStats[att.itemId]!.lastCorrect = att.correct;
  }

  const pendingItemIds: string[] = [];
  let assuredCount = 0;

  for (const id of lessonItemIds) {
    const stat = itemStats[id]!;
    if (stat.independentCleanHits >= 2 && stat.lastCorrect) {
      assuredCount += 1;
    } else {
      pendingItemIds.push(id);
    }
  }

  return {
    isBlockAssured: pendingItemIds.length === 0,
    assuredCount,
    totalCount: lessonItemIds.length,
    pendingItemIds,
    itemStats
  };
}

/**
 * Genera una ronda de práctica adicional para repaso continuo o refuerzo de piezas pendientes:
 * - Si quedan pocas piezas pendientes (1 o 2), añade piezas de contraste del mismo bloque para mantener variedad y evitar repeticiones consecutivas.
 * - Baraja la ronda con el algoritmo anti-orden serial Gojūon evitando que la primera coincida con la última respondida.
 */
export function buildContinuationRoundCards(
  lesson: Lesson,
  targetItemIds: string[],
  lastItemId: string | null = null,
  rng: () => number = Math.random,
  exerciseSlotNumber: number = 3
): AdaptiveDeckCard[] {
  const poolItemIds = [...targetItemIds];
  if (poolItemIds.length < 4 && lesson.itemIds.length >= 4) {
    const others = lesson.itemIds.filter((id) => !poolItemIds.includes(id));
    for (const otherId of others) {
      poolItemIds.push(otherId);
      if (poolItemIds.length >= 4) break;
    }
  }

  const roundCards: AdaptiveDeckCard[] = [];
  for (const itemId of poolItemIds) {
    const it = itemFor(itemId);
    if (!it) continue;
    const pType = classifyPieceType(it);
    const badge: 'Kana' | 'Palabra' | 'Kanji' | 'Frase' =
      pType === 'kana' ? 'Kana' : pType === 'kanji' ? 'Kanji' : pType === 'frase' ? 'Frase' : 'Palabra';

    roundCards.push({
      key: `cont-${it.id}-${exerciseSlotNumber}-${Math.random().toString(36).slice(2, 6)}`,
      item: it,
      lessonId: lesson.id,
      stage: it.stage ?? lesson.stage ?? 'Fundamentos',
      themeTitleEs: lesson.title.trim(),
      phase: 'practice',
      badgeLabel: badge,
      isUntaughtKanji: false,
      reason: 'repaso',
      reasonLabelEs: `Refuerzo continuo · Vuelta ${exerciseSlotNumber}`,
      requeuedCount: 0,
      exerciseSlotNumber
    });
  }

  return shufflePracticeCardsAntiSerial(roundCards, lesson.itemIds, lastItemId, rng);
}

export function buildAdaptiveBatchDeck(
  session: Session,
  lesson: Lesson,
  weakPoints: WeakPointEntry[],
  options?: {
    weakPointsOnly?: boolean;
    exposedItemIds?: Record<string, boolean>;
    shuffleSeed?: number;
  }
): AdaptiveDeckCard[] {
  const rng = createBatchRng(options?.shuffleSeed);
  const maxWeak = reviewPolicy.maxWeakPointsPerBatch ?? 2;
  const maxReviews = reviewPolicy.maxReviewsPerBatch ?? 4;
  const seenItemIds = new Set<string>();
  const practicedIds = new Set(session.attempts.map((a) => a.itemId));
  const exposedIds = new Set<string>(Object.keys(options?.exposedItemIds ?? {}));
  for (const id of practicedIds) exposedIds.add(id);

  const toBadge = (it: Item): 'Kana' | 'Palabra' | 'Kanji' | 'Frase' => {
    const pType = classifyPieceType(it);
    if (pType === 'kana') return 'Kana';
    if (pType === 'kanji') return 'Kanji';
    if (pType === 'frase') return 'Frase';
    return 'Palabra';
  };

  // Modo solo puntos débiles ("Reforzar ahora")
  if (options?.weakPointsOnly) {
    const weakDeck: AdaptiveDeckCard[] = [];
    for (const wp of weakPoints) {
      if (seenItemIds.has(wp.item.id)) continue;
      seenItemIds.add(wp.item.id);
      weakDeck.push({
        key: `wp-${wp.item.id}`,
        item: wp.item,
        lessonId: wp.lessonId,
        stage: wp.stage,
        themeTitleEs: wp.themeTitleEs,
        phase: 'review',
        badgeLabel: toBadge(wp.item),
        isUntaughtKanji: false,
        reason: 'punto_debil',
        reasonLabelEs: `Punto débil · ${wp.reasonLabelEs}`,
        weakPointInfo: wp,
        requiresPreStudyContrast: true,
        requeuedCount: 0,
        exerciseSlotNumber: 1
      });

      if (wp.confusedWithItem && !seenItemIds.has(wp.confusedWithItem.id)) {
        seenItemIds.add(wp.confusedWithItem.id);
        const pairLesson =
          lessons.find((l) => l.itemIds.includes(wp.confusedWithItem!.id)) ?? lesson;
        weakDeck.push({
          key: `wp-pair-${wp.confusedWithItem.id}`,
          item: wp.confusedWithItem,
          lessonId: pairLesson.id,
          stage: wp.confusedWithItem.stage ?? pairLesson.stage ?? 'Fundamentos',
          themeTitleEs: pairLesson.title.replace(/\(.*?\)/g, '').trim(),
          phase: 'review',
          badgeLabel: toBadge(wp.confusedWithItem),
          isUntaughtKanji: false,
          reason: 'punto_debil',
          reasonLabelEs: `Contraste directo con ${wp.item.jp}`,
          requiresPreStudyContrast: false,
          requeuedCount: 0,
          exerciseSlotNumber: 1
        });
      }
    }
    return shufflePracticeCardsAntiSerial(weakDeck, lesson.itemIds, null, rng);
  }

  // 1. Puntos débiles urgentes (hasta maxWeak)
  const weakCards: AdaptiveDeckCard[] = [];
  for (const wp of weakPoints.slice(0, maxWeak)) {
    if (seenItemIds.has(wp.item.id)) continue;
    seenItemIds.add(wp.item.id);
    weakCards.push({
      key: `wp-${wp.item.id}`,
      item: wp.item,
      lessonId: wp.lessonId,
      stage: wp.stage,
      themeTitleEs: wp.themeTitleEs,
      phase: 'review',
      badgeLabel: toBadge(wp.item),
      isUntaughtKanji: false,
      reason: 'punto_debil',
      reasonLabelEs: `Punto débil · ${wp.reasonLabelEs}`,
      weakPointInfo: wp,
      requiresPreStudyContrast: true,
      requeuedCount: 0,
      exerciseSlotNumber: 1
    });

    if (wp.confusedWithItem && !seenItemIds.has(wp.confusedWithItem.id)) {
      seenItemIds.add(wp.confusedWithItem.id);
      const pairLesson =
        lessons.find((l) => l.itemIds.includes(wp.confusedWithItem!.id)) ?? lesson;
      weakCards.push({
        key: `wp-pair-${wp.confusedWithItem.id}`,
        item: wp.confusedWithItem,
        lessonId: pairLesson.id,
        stage: wp.confusedWithItem.stage ?? pairLesson.stage ?? 'Fundamentos',
        themeTitleEs: pairLesson.title.replace(/\(.*?\)/g, '').trim(),
        phase: 'review',
        badgeLabel: toBadge(wp.confusedWithItem),
        isUntaughtKanji: false,
        reason: 'punto_debil',
        reasonLabelEs: `Contraste directo con ${wp.item.jp}`,
        requiresPreStudyContrast: false,
        requeuedCount: 0,
        exerciseSlotNumber: 1
      });
    }
  }

  // 2. Repasos vencidos FSRS (hasta maxReviews)
  const reviewQueue = buildReviewQueue(session);
  const dueReviewCards: AdaptiveDeckCard[] = [];
  for (const rev of reviewQueue.dueNow) {
    if (dueReviewCards.length >= maxReviews) break;
    const it = rev.item;
    if (!it || seenItemIds.has(it.id)) continue;
    seenItemIds.add(it.id);
    const revLesson =
      lessons.find((l) => l.id === rev.recommendedTask.lessonId) ??
      lessons.find((l) => l.itemIds.includes(it.id)) ??
      lesson;
    dueReviewCards.push({
      key: `rev-${it.id}`,
      item: it,
      lessonId: revLesson.id,
      stage: it.stage ?? revLesson.stage ?? 'Fundamentos',
      themeTitleEs: revLesson.title.trim(),
      phase: 'review',
      badgeLabel: toBadge(it),
      isUntaughtKanji: false,
      reason: 'repaso',
      reasonLabelEs: 'Repaso vencido FSRS',
      requeuedCount: 0,
      exerciseSlotNumber: 1
    });
  }

  // 3. Ítems del paso actual (lesson.itemIds)
  const cleanTitle = lesson.title.trim();
  const unexposedIds = lesson.itemIds.filter((id) => !exposedIds.has(id));
  const hasTeaching = unexposedIds.length > 0;

  const teachingCards: AdaptiveDeckCard[] = [];
  let lastTeachingItemId: string | null = null;

  if (hasTeaching) {
    // Fase teaching: presentar los ítems en su orden canónico estricto (ej. a -> i -> u -> e -> o)
    for (const itemId of unexposedIds) {
      const it = itemFor(itemId);
      if (!it) continue;
      const pType = classifyPieceType(it);
      teachingCards.push({
        key: `teach-${it.id}`,
        item: it,
        lessonId: lesson.id,
        stage: it.stage ?? lesson.stage ?? 'Fundamentos',
        themeTitleEs: cleanTitle,
        phase: 'teaching',
        badgeLabel: toBadge(it),
        isUntaughtKanji: pType === 'kanji',
        reason: 'nuevo',
        reasonLabelEs: 'Primera exposición',
        requeuedCount: 0,
        exerciseSlotNumber: 0
      });
    }
    lastTeachingItemId = unexposedIds[unexposedIds.length - 1] ?? null;
  }

  // Ronda 1 de práctica: los N ítems completos del paso actual
  const round1Cards: AdaptiveDeckCard[] = [];
  for (const itemId of lesson.itemIds) {
    const it = itemFor(itemId);
    if (!it) continue;
    const isPracticed = practicedIds.has(it.id);
    round1Cards.push({
      key: `prac1-${it.id}`,
      item: it,
      lessonId: lesson.id,
      stage: it.stage ?? lesson.stage ?? 'Fundamentos',
      themeTitleEs: cleanTitle,
      phase: 'practice',
      badgeLabel: toBadge(it),
      isUntaughtKanji: false,
      reason: isPracticed ? 'repaso' : 'nuevo',
      reasonLabelEs: isPracticed ? 'Práctica del paso actual' : 'Recuperación escrita 1',
      requeuedCount: 0,
      exerciseSlotNumber: 1
    });
  }

  // Ronda 2 de práctica: segunda vuelta con modalidad alternada (exerciseSlotNumber: 2)
  const round2Cards: AdaptiveDeckCard[] = [];
  for (const itemId of lesson.itemIds) {
    const it = itemFor(itemId);
    if (!it) continue;
    round2Cards.push({
      key: `prac2-${it.id}`,
      item: it,
      lessonId: lesson.id,
      stage: it.stage ?? lesson.stage ?? 'Fundamentos',
      themeTitleEs: cleanTitle,
      phase: 'practice',
      badgeLabel: toBadge(it),
      isUntaughtKanji: false,
      reason: 'nuevo',
      reasonLabelEs: 'Recuperación escrita 2',
      requeuedCount: 0,
      exerciseSlotNumber: 2
    });
  }

  // Barajar Ronda 1 evitando orden serial y sin que la primera coincida con el último ítem de teaching
  const shuffledRound1 = shufflePracticeCardsAntiSerial(
    round1Cards,
    lesson.itemIds,
    lastTeachingItemId,
    rng
  );

  const round1LastItem =
    shuffledRound1.length > 0 ? shuffledRound1[shuffledRound1.length - 1]!.item.id : null;

  // Barajar Ronda 2 evitando orden serial y sin colisión inmediata con el último de Ronda 1
  const shuffledRound2 = shufflePracticeCardsAntiSerial(
    round2Cards,
    lesson.itemIds,
    round1LastItem,
    rng
  );

  // Mezclar repasos vencidos y puntos débiles intercalados con la práctica
  const extraCards = [...weakCards, ...dueReviewCards];
  const shuffledExtra = shufflePracticeCardsAntiSerial(extraCards, lesson.itemIds, null, rng);

  // Intercalar extras: insertar un extra cada 2-3 tarjetas de práctica
  const combinedPractice: AdaptiveDeckCard[] = [];
  const practiceCardsPool = [...shuffledRound1, ...shuffledRound2];
  let extraIdx = 0;

  for (let i = 0; i < practiceCardsPool.length; i++) {
    combinedPractice.push(practiceCardsPool[i]!);
    // Cada 3 tarjetas de práctica, si hay extras disponibles, insertar uno
    if ((i + 1) % 3 === 0 && extraIdx < shuffledExtra.length) {
      combinedPractice.push(shuffledExtra[extraIdx]!);
      extraIdx++;
    }
  }
  // Añadir cualquier extra restante al final
  while (extraIdx < shuffledExtra.length) {
    combinedPractice.push(shuffledExtra[extraIdx]!);
    extraIdx++;
  }

  // Ensamblar mazo: primero presentación en orden canónico (teaching), luego práctica desordenada
  return [...teachingCards, ...combinedPractice];
}

/**
 * Reproduce cronológicamente una lista de eventos append-only y reconstruye de manera
 * 100 % determinista la sesión, las tarjetas FSRS y los puntos débiles.
 * Parte 2:
 * - Ignora 'exposure' y 'legacy-copy' en el estado de memoria (fsrsCards, session.attempts, confianza).
 * - Calcula la mediana de latencia para "Easy" por (pieceType, exerciseType).
 */
export function replayStudyEventsToState(
  events: StudyLogEvent[],
  initialLessonId?: string
): ReplayedStudyState {
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
  const session = freshSession();
  // En una sesión reconstruida desde el registro, las presentaciones iniciales se pueblan desde exposiciones reales
  session.presentations = [];
  if (initialLessonId) {
    session.currentLessonId = initialLessonId;
  }

  const rawCards = new Map<
    string,
    { card: Card; lastRating: DerivedFsrsRating; lastAt: string }
  >();
  const attemptCountsByItem: Record<string, number> = {};
  const lastExerciseByItem: Record<string, ExerciseType> = {};
  const exposedItemIds: Record<string, boolean> = {};
  const lastConfusedByItem: Record<string, string> = {};
  const presentedSet = new Set<string>();
  const completedLessonsSet = new Set<string>(session.completedLessonIds);
  const validLatenciesByType: Record<StudyPieceType, number[]> = {
    kana: [],
    palabra: [],
    kanji: [],
    frase: []
  };
  const validLatenciesByExercise: Record<string, number[]> = {};

  for (const rawEv of sorted) {
    const ev = normalizeStoredStudyEvent(rawEv);

    if (ev.kind === 'session_lifecycle') {
      session.currentLessonId = ev.lessonId;
      if (ev.action === 'complete' || ev.action === 'exit_midway') {
        const targetLesson = lessons.find((l) => l.id === ev.lessonId);
        const lessonAttempts = session.attempts.filter(
          (a) => a.lessonId === ev.lessonId || targetLesson?.itemIds.includes(a.itemId)
        );
        const indepItems = new Set(
          lessonAttempts
            .filter((a) => a.correct && !a.assisted && !a.correction)
            .map((a) => a.itemId)
        );
        const requiredIndep = targetLesson
          ? Math.max(1, Math.ceil(targetLesson.itemIds.length * 0.8))
          : 1;
        if (
          (ev.action === 'complete' && lessonAttempts.length === 0) ||
          indepItems.size >= requiredIndep
        ) {
          completedLessonsSet.add(ev.lessonId);
          const currentIdx = lessons.findIndex((l) => l.id === ev.lessonId);
          if (currentIdx >= 0 && currentIdx + 1 < lessons.length) {
            session.currentLessonId = lessons[currentIdx + 1]!.id;
          }
        }
      }
      continue;
    }

    if (ev.kind === 'exposure') {
      // Parte 2: la fase teaching genera un evento 'exposure' sin calificación y sin efecto en FSRS ni en la confianza
      session.currentLessonId = ev.lessonId;
      exposedItemIds[ev.itemId] = true;
      if (!presentedSet.has(`${ev.lessonId}:${ev.itemId}`)) {
        presentedSet.add(`${ev.lessonId}:${ev.itemId}`);
        session.presentations.push({
          id: `pres-${ev.id}`,
          lessonId: ev.lessonId,
          stepId: `step-${ev.itemId}`,
          itemId: ev.itemId,
          at: ev.at
        });
      }
      continue;
    }

    // Parte 2: eventos antiguos de copia ('legacy-copy') NO cuentan para el estado de memoria ni para la confianza
    if (isLegacyCopyAttempt(ev)) {
      continue;
    }

    const exType = ev.exerciseType as ExerciseType;
    session.currentLessonId = ev.lessonId;
    exposedItemIds[ev.itemId] = true;
    attemptCountsByItem[ev.itemId] = (attemptCountsByItem[ev.itemId] ?? 0) + 1;
    lastExerciseByItem[ev.itemId] = exType;

    // Sanitizar latencia cruda según reglas de la Parte 4.1
    const sanitizedLatency = sanitizeAttemptLatencies(
      ev.msHastaPrimeraTecla,
      ev.msEscritura,
      ev.pestañaOcultaDurante
    );

    // Parte 2: La mediana de latencia para "Easy" se calcula por (pieceType, exerciseType)
    const bucketKey = latencyBucketKey(ev.pieceType, exType);
    const priorForExercise = validLatenciesByExercise[bucketKey] ?? [];

    const derivedRating = deriveVersionedAttemptRating({
      correct: ev.correct,
      usedReveal: ev.usedReveal,
      isSecondAttemptInCard: Boolean(ev.isSecondAttemptInCard),
      totalValidLatencyMs: sanitizedLatency.totalValidLatencyMs,
      priorValidLatenciesForType: priorForExercise,
      versionPolitica: ev.versionPolitica ?? CURRENT_POLICY_VERSION
    });

    if (ev.correct && sanitizedLatency.totalValidLatencyMs !== null) {
      priorForExercise.push(sanitizedLatency.totalValidLatencyMs);
      validLatenciesByExercise[bucketKey] = priorForExercise;
      validLatenciesByType[ev.pieceType]?.push(sanitizedLatency.totalValidLatencyMs);
    }

    if (ev.confusedWithItemId) {
      lastConfusedByItem[ev.itemId] = ev.confusedWithItemId;
    } else if (ev.correct && !ev.usedReveal) {
      delete lastConfusedByItem[ev.itemId];
    }

    if (!presentedSet.has(`${ev.lessonId}:${ev.itemId}`)) {
      presentedSet.add(`${ev.lessonId}:${ev.itemId}`);
      const presentation: PresentationRecord = {
        id: `pres-${ev.id}`,
        lessonId: ev.lessonId,
        stepId: `step-${ev.itemId}`,
        itemId: ev.itemId,
        at: ev.at
      };
      session.presentations.push(presentation);
    }

    const attempt: Attempt = {
      id: ev.id,
      taskId: `task-${ev.itemId}-${exType}`,
      itemId: ev.itemId,
      lessonId: ev.lessonId,
      objectiveId: `obj-${ev.lessonId}`,
      kind:
        ev.expectedScript === 'romaji'
          ? 'romaji'
          : ev.pieceType === 'frase'
            ? 'sentence'
            : 'kana',
      modality: ev.cueKind === 'audio' ? 'listening' : 'keyboard',
      prompt: ev.expected,
      answer: ev.normalizedGiven,
      expected: ev.expected,
      given: ev.normalizedGiven,
      correct: ev.correct,
      assisted: ev.usedReveal || Boolean(ev.isSecondAttemptInCard),
      correction: Boolean(ev.isSecondAttemptInCard),
      rating: derivedRating,
      at: ev.at
    };
    session.attempts.push(attempt);

    // Actualizar tarjeta FSRS determinista con las 4 calificaciones (Again, Hard, Good, Easy)
    const reviewDate = new Date(ev.at);
    const existing = rawCards.get(ev.itemId);
    const baseCard = existing ? existing.card : createEmptyCard(reviewDate);
    const rating = toTsFsrsRating(derivedRating);
    const outcome = scheduler.next(baseCard, reviewDate, rating);
    rawCards.set(ev.itemId, {
      card: outcome.card,
      lastRating: derivedRating,
      lastAt: ev.at
    });
  }

  for (const lesson of lessons) {
    const indepItems = new Set(
      session.attempts
        .filter(
          (a) =>
            lesson.itemIds.includes(a.itemId) &&
            a.correct &&
            !a.assisted &&
            !a.correction
        )
        .map((a) => a.itemId)
    );
    if (indepItems.size >= Math.max(1, Math.ceil(lesson.itemIds.length * 0.8))) {
      completedLessonsSet.add(lesson.id);
    }
  }

  session.completedLessonIds = Array.from(completedLessonsSet);

  const fsrsCards: Record<string, ReplayedFsrsCardState> = {};
  for (const [itemId, entry] of rawCards.entries()) {
    fsrsCards[itemId] = {
      itemId,
      stabilityDays: Number(entry.card.stability.toFixed(4)),
      difficulty: Number(entry.card.difficulty.toFixed(4)),
      reps: entry.card.reps,
      lapses: entry.card.lapses,
      lastRating: entry.lastRating,
      lastReviewIso: entry.lastAt,
      dueIso: entry.card.due.toISOString()
    };
  }

  const weakPoints = detectWeakPoints(sorted);

  return {
    session,
    fsrsCards,
    attemptCountsByItem,
    lastExerciseByItem,
    exposedItemIds,
    lastConfusedByItem,
    weakPoints,
    validLatenciesByType,
    validLatenciesByExercise
  };
}

// ============================================================================
// ALMACENAMIENTO APPEND-ONLY EN INDEXEDDB + COLA DE VACIADO EN VISIBILITYCHANGE/PAGEHIDE
// ============================================================================
const memoryEventsFallback: Map<string, StudyLogEvent> = new Map();
const pendingFlushQueue: StudyLogEvent[] = [];
let lifecycleListenersRegistered = false;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openEventsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_DATABASE_NAME, STUDY_LOG_SCHEMA_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        const store = db.createObjectStore(IDB_STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_at', 'at', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir IndexedDB'));
  });
}

async function writeSingleEventToIdb(rawEvent: StudyLogEvent): Promise<void> {
  const event = normalizeStoredStudyEvent(rawEvent);
  memoryEventsFallback.set(event.id, event);
  if (!hasIndexedDb()) return;

  const db = await openEventsDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
    const store = tx.objectStore(IDB_STORE_NAME);
    store.put(event);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Error al escribir evento en IndexedDB'));
    };
  });
}

export async function flushPendingStudyEvents(): Promise<void> {
  while (pendingFlushQueue.length > 0) {
    const ev = pendingFlushQueue.shift();
    if (ev) {
      await writeSingleEventToIdb(ev);
    }
  }
}

export function registerPageVisibilityFlush(onHiddenCallback?: () => void): void {
  if (lifecycleListenersRegistered || typeof window === 'undefined') return;
  lifecycleListenersRegistered = true;

  const flushNow = () => {
    if (onHiddenCallback) {
      onHiddenCallback();
    }
    void flushPendingStudyEvents();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushNow();
    }
  });
  window.addEventListener('pagehide', flushNow);
}

export async function appendStudyEvent(rawEvent: StudyLogEvent): Promise<StudyLogEvent> {
  const event = normalizeStoredStudyEvent(rawEvent);
  memoryEventsFallback.set(event.id, event);
  pendingFlushQueue.push(event);
  await flushPendingStudyEvents();
  return event;
}

export async function loadAllStudyEvents(profileId?: string): Promise<StudyLogEvent[]> {
  const filterByProfile = (list: StudyLogEvent[]): StudyLogEvent[] => {
    if (!profileId) return list;
    const defaultId = resolveDefaultProfileId();
    return list.filter((ev) => {
      if (ev.profileId === profileId) return true;
      if (
        (profileId === defaultId || profileId === 'perfil-principal') &&
        (!ev.profileId || ev.profileId === 'default' || ev.profileId === 'perfil-principal')
      ) {
        return true;
      }
      return false;
    });
  };

  if (!hasIndexedDb()) {
    return filterByProfile(
      Array.from(memoryEventsFallback.values())
        .map(normalizeStoredStudyEvent)
        .sort((a, b) => a.at.localeCompare(b.at))
    );
  }

  try {
    const db = await openEventsDb();
    const rows = await new Promise<StudyLogEvent[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const store = tx.objectStore(IDB_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StudyLogEvent[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('No se pudieron leer los eventos de IndexedDB'));
      };
    });
    const normalizedRows = rows.map(normalizeStoredStudyEvent);
    for (const r of normalizedRows) {
      memoryEventsFallback.set(r.id, r);
    }
    return filterByProfile(normalizedRows.sort((a, b) => a.at.localeCompare(b.at)));
  } catch {
    return filterByProfile(
      Array.from(memoryEventsFallback.values())
        .map(normalizeStoredStudyEvent)
        .sort((a, b) => a.at.localeCompare(b.at))
    );
  }
}

export function serializeStudyLogToJson(
  events: StudyLogEvent[],
  profileId: string = resolveDefaultProfileId()
): string {
  const normalizedEvents = events.map(normalizeStoredStudyEvent);
  const payload: ExportedStudyLogPayload = {
    format: 'shirube-append-log',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profileId,
    eventsCount: normalizedEvents.length,
    events: normalizedEvents
  };
  return JSON.stringify(payload, null, 2);
}

export async function importStudyLogFromJson(
  rawJson: string,
  targetProfileId?: string
): Promise<StudyLogEvent[]> {
  const parsed = JSON.parse(rawJson) as Partial<ExportedStudyLogPayload>;
  if (
    parsed.format !== 'shirube-append-log' ||
    parsed.schemaVersion !== STUDY_LOG_SCHEMA_VERSION ||
    !Array.isArray(parsed.events)
  ) {
    throw new Error('Formato de registro inválido o versión de esquema incompatible.');
  }

  for (const ev of parsed.events) {
    if (!ev || typeof ev.id !== 'string' || typeof ev.at !== 'string') {
      throw new Error('Evento corrupto dentro del archivo JSON.');
    }
    const normalized = normalizeStoredStudyEvent(
      targetProfileId ? { ...ev, profileId: targetProfileId } : ev
    );
    await writeSingleEventToIdb(normalized);
  }

  return loadAllStudyEvents(targetProfileId);
}

export async function clearAllStudyEvents(profileId?: string): Promise<StudyLogEvent[]> {
  if (!profileId) {
    memoryEventsFallback.clear();
  } else {
    for (const [id, ev] of memoryEventsFallback.entries()) {
      if (ev.profileId === profileId) {
        memoryEventsFallback.delete(id);
      }
    }
  }
  if (!hasIndexedDb()) return [];
  try {
    const db = await openEventsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(IDB_STORE_NAME);
      if (!profileId) {
        store.clear();
      } else {
        const getAllReq = store.getAll();
        getAllReq.onsuccess = () => {
          const all = (getAllReq.result as StudyLogEvent[]) ?? [];
          for (const ev of all) {
            const norm = normalizeStoredStudyEvent(ev);
            if (norm.profileId === profileId) {
              store.delete(ev.id);
            }
          }
        };
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('No se pudo limpiar IndexedDB'));
      };
    });
    return [];
  } catch {
    return [];
  }
}

export function readLegacyLocalStorageDump(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const legacyKeys: Record<string, unknown> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('shirube.profiles.')) {
        const val = window.localStorage.getItem(k);
        if (val) {
          try {
            legacyKeys[k] = JSON.parse(val);
          } catch {
            legacyKeys[k] = val;
          }
        }
      }
    }
    if (Object.keys(legacyKeys).length === 0) return null;
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        note: 'Respaldo de perfiles previos en localStorage',
        data: legacyKeys
      },
      null,
      2
    );
  } catch {
    return null;
  }
}
