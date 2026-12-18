import { createEmptyCard, Rating, type Card } from 'ts-fsrs';
import {
  applySiblingBurying,
  computeFireImplicitCredits,
  orderBacklogByDescendingRetrievability,
  type FireEdge,
  type FireModality
} from '../course/fire-propagation';
import { createShirubeScheduler, MEMORY_POLICY } from '../course/fsrs-scheduler';
import { itemFor, items, lessons, type Item, type Lesson, type StageId } from '../course/catalog';
import reviewPolicy from '../course/review-policy.json';
import {
  countDistinctIndependentDays,
  MIN_MASTERY_DISTINCT_DAYS,
  MIN_MASTERY_INDEPENDENT_HITS
} from '../course/eligibility';
import {
  buildReviewQueueFromCards,
  projectCardsByModalityFromSession
} from '../course/reviews';
import { freshSession, type Attempt, type PresentationRecord, type Session } from '../course/session';
import {
  chooseExerciseType,
  classifyPieceType,
  cleanDisplayEs,
  type CueKind,
  type ExerciseType,
  type ExpectedScript,
  type GeneratedExercise,
  type LoggedExerciseType,
  type StudyPieceType
} from './exercise-engine';
import { resolveDefaultProfileId } from './profile-store';

export { resolveDefaultProfileId };

export type {
  CueKind,
  ExerciseType,
  ExpectedScript,
  GeneratedExercise,
  LoggedExerciseType,
  StudyPieceType
};

export const STUDY_LOG_SCHEMA_VERSION = 1 as const;
export const CURRENT_POLICY_VERSION = reviewPolicy.version || 'shirube-review-policy-v4';
const IDB_DATABASE_NAME = 'shirube_event_log_db_v1';
const IDB_STORE_NAME = 'events';

export type StudyPhaseKind = 'teaching' | 'practice' | 'review';
export type DerivedFsrsRating = 'Again' | 'Hard' | 'Good' | 'Easy';

const VALID_EXERCISE_TYPES = new Set<string>(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'HW']);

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

export type CardBadgeLabel = 'Kana' | 'Palabra' | 'Kanji' | 'Frase' | 'Partícula' | 'Conector';

export function resolveCardBadgeLabel(item: Item): CardBadgeLabel {
  if (item.kind === 'grammar') {
    if (item.id.includes('particle') || item.id === 'desu-copula') {
      return 'Partícula';
    }
    return 'Conector';
  }
  const pType = classifyPieceType(item);
  if (pType === 'kana') return 'Kana';
  if (pType === 'kanji') return 'Kanji';
  if (pType === 'frase') return 'Frase';
  return 'Palabra';
}

export interface AdaptiveDeckCard {
  key: string;
  item: Item;
  lessonId: string;
  stage: StageId;
  themeTitleEs: string;
  phase: 'teaching' | 'practice' | 'review';
  badgeLabel: CardBadgeLabel;
  isUntaughtKanji: boolean;
  reason: 'punto_debil' | 'repaso' | 'nuevo';
  reasonLabelEs: string;
  weakPointInfo?: WeakPointEntry;
  requiresPreStudyContrast?: boolean;
  requeuedCount?: number;
  /** Orden de ejercicio dentro de la tanda para alternar tipos sin repetir */
  exerciseSlotNumber?: number;
  /** Etiqueta de micro-oleada progresiva (ej. "Ola 1/3") */
  waveLabelEs?: string;
}

export type FsrsModalityKey =
  | 'production'
  | 'listening'
  | 'kanji-reading'
  | 'kana-reading'
  | 'grammar-cloze'
  | 'reading-meaning'
  | 'handwriting';

export function exerciseTypeToFsrsModality(exType: ExerciseType | 'HW'): FsrsModalityKey {
  switch (exType) {
    case 'P1':
      return 'production';
    case 'P2':
      return 'listening';
    case 'P3':
      return 'kanji-reading';
    case 'P4':
      return 'kana-reading';
    case 'P5':
      return 'grammar-cloze';
    case 'P6':
      return 'reading-meaning';
    case 'HW':
      return 'handwriting';
  }
}

export function modalityCardKey(itemId: string, modality: FsrsModalityKey): string {
  return `${itemId}::${modality}`;
}

export interface ReplayedStudyState {
  session: Session;
  fsrsCards: Record<string, ReplayedFsrsCardState>;
  fsrsCardsByItemModality: Record<string, ReplayedFsrsCardState>;
  fireImplicitCredits: Record<string, number>;
  attemptCountsByItem: Record<string, number>;
  lastExerciseByItem: Record<string, ExerciseType>;
  exposedItemIds: Record<string, boolean>;
  lastConfusedByItem: Record<string, string>;
  weakPoints: WeakPointEntry[];
  validLatenciesByType: Record<StudyPieceType, number[]>;
  validLatenciesByExercise: Record<string, number[]>;
}

let fireEdgesCache: FireEdge[] | null = null;
let fireEdgesLoadPromise: Promise<FireEdge[]> | null = null;

/**
 * Carga diferida y cacheada de `fire-edges.generated.json` (2.601 aristas)
 * para mantener el chunk inicial <= 200 KiB gzip.
 */
export function ensureFireEdgesLoaded(): Promise<FireEdge[]> {
  if (fireEdgesCache !== null) {
    return Promise.resolve(fireEdgesCache);
  }
  if (!fireEdgesLoadPromise) {
    fireEdgesLoadPromise = import('../course/fire-edges.generated.json')
      .then((mod) => {
        const raw = mod as {
          default?: { edges?: FireEdge[] };
          edges?: FireEdge[];
        };
        const edges = raw.default?.edges ?? raw.edges ?? [];
        fireEdgesCache = edges;
        return edges;
      })
      .catch(() => {
        fireEdgesCache = [];
        return fireEdgesCache;
      });
  }
  return fireEdgesLoadPromise;
}

export function getLoadedFireEdges(): FireEdge[] {
  return fireEdgesCache ?? [];
}

function fsrsModalityToFireModality(mod: FsrsModalityKey): FireModality | null {
  if (mod === 'reading-meaning' || mod === 'kanji-reading' || mod === 'kana-reading') {
    return 'reading';
  }
  return null;
}

export function getFsrsStateForItem(
  state: Pick<ReplayedStudyState, 'fsrsCards' | 'fsrsCardsByItemModality'>,
  itemId: string,
  modality?: FsrsModalityKey
): ReplayedFsrsCardState | undefined {
  if (modality) {
    return state.fsrsCardsByItemModality[modalityCardKey(itemId, modality)];
  }
  return state.fsrsCards[itemId];
}

export interface ExportedStudyLogPayload {
  format: 'shirube-append-log';
  schemaVersion: typeof STUDY_LOG_SCHEMA_VERSION;
  exportedAt: string;
  profileId: string;
  eventsCount: number;
  events: StudyLogEvent[];
}

export const FSRS_RECOVERY_MODE_STORAGE_KEY = 'shirube:fsrs-recovery-mode';

function resolveLocalStorageSafe(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function getFsrsRecoveryMode(): boolean {
  const storage = resolveLocalStorageSafe();
  if (!storage) return false;
  try {
    return storage.getItem(FSRS_RECOVERY_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setFsrsRecoveryMode(enabled: boolean): void {
  const storage = resolveLocalStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(FSRS_RECOVERY_MODE_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

const normalScheduler = createShirubeScheduler(reviewPolicy.fsrsRequestRetention);
const recoveryScheduler = createShirubeScheduler(MEMORY_POLICY.recoveryRetention);

export function getActiveStudyScheduler(recoveryMode: boolean = getFsrsRecoveryMode()) {
  return recoveryMode ? recoveryScheduler : normalScheduler;
}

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
export function normalizeStoredStudyEvent(
  ev: StudyLogEvent,
  defaultProfileId: string = resolveDefaultProfileId()
): StudyLogEvent {
  const canonicalProfileId =
    !ev.profileId || ev.profileId === 'default'
      ? defaultProfileId
      : ev.profileId;

  if (ev.kind === 'attempt' && isLegacyCopyAttempt(ev)) {
    if (ev.profileId === canonicalProfileId && ev.exerciseType === 'legacy-copy') {
      return ev;
    }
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

function sortStudyEventsChronologically<T extends { at: string }>(events: readonly T[]): T[] {
  for (let i = 1; i < events.length; i++) {
    if (events[i - 1]!.at.localeCompare(events[i]!.at) > 0) {
      return [...events].sort((a, b) => a.at.localeCompare(b.at));
    }
  }
  return events as T[];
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
 * Calificación determinista versionada (v5):
 * - Again: fallo (!correct), acierto tras "Ver respuesta" (usedReveal) o segundo intento tras corrección
 *   (isSecondAttemptInCard). Ninguna pista o corrección avanza la estabilidad FSRS como Hard.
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
  if (usedReveal || isSecondAttemptInCard) return 'Again';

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
      cleanDisplayEs(targetItem.meaning).toLowerCase(),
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
      cleanDisplayEs(candidate.meaning).toLowerCase()
    ].filter(Boolean);

    if (forms.includes(clean)) {
      return candidate.id;
    }
  }
  return null;
}

function extractContrastLinesFromCatalog(item: Item, confusedItem: Item | null): string[] {
  const lines: string[] = [];
  const sideMatches = (sideText: string, target: Item) =>
    sideText.includes(target.jp) || sideText.includes(target.reading);
  const comparisonMatchesConfused = Boolean(
    item.comparison &&
      (!confusedItem ||
        sideMatches(item.comparison.left.jp, confusedItem) ||
        sideMatches(item.comparison.right.jp, confusedItem))
  );
  if (item.comparison && comparisonMatchesConfused) {
    lines.push(
      `${item.comparison.left.jp}: ${item.comparison.left.howToUseEs}`
    );
    lines.push(
      `${item.comparison.right.jp}: ${item.comparison.right.howToUseEs}`
    );
    return lines.slice(0, 2);
  }
  const cleanMeaning = (it: Item) =>
    cleanDisplayEs(it.meaning ?? it.romaji);
  if (confusedItem) {
    if (item.contrastNote && item.contrastNote.includes(confusedItem.jp)) {
      lines.push(item.contrastNote);
    } else {
      lines.push(
        item.phoneticTipEs
          ? `${item.jp} (${item.romaji} · ${cleanMeaning(item)}): ${item.phoneticTipEs}`
          : `${item.jp} (${item.romaji}) = ${cleanMeaning(item)}.`
      );
      lines.push(
        confusedItem.phoneticTipEs
          ? `${confusedItem.jp} (${confusedItem.romaji} · ${cleanMeaning(confusedItem)}): ${confusedItem.phoneticTipEs}`
          : `${confusedItem.jp} (${confusedItem.romaji}) = ${cleanMeaning(confusedItem)}.`
      );
    }
    return lines.slice(0, 2);
  }
  if (item.contrastNote) {
    lines.push(item.contrastNote);
  } else if (item.grammarNote) {
    lines.push(item.grammarNote);
  } else {
    lines.push(`${item.jp} (${item.romaji}) = ${cleanMeaning(item)}.`);
  }
  return lines.slice(0, 2);
}

function computeWeakPointsFromAttempts(
  attemptsByItem: Map<string, StudyAttemptEvent[]>
): WeakPointEntry[] {
  const windowSize = reviewPolicy.weakPointRecentAttemptsWindow ?? 6;
  const minAgain = reviewPolicy.weakPointMinAgainCount ?? 3;
  const minConfusion = reviewPolicy.weakPointMinConfusionCount ?? 2;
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
 * Detecta puntos débiles de forma 100 % determinista ignorando eventos 'legacy-copy' y 'exposure':
 * - >= 3 Again en los últimos 6 intentos válidos del ítem, O
 * - >= 2 confusiones con el mismo ítem (confusedWithItemId).
 */
export function detectWeakPoints(events: StudyLogEvent[]): WeakPointEntry[] {
  const attemptsByItem = new Map<string, StudyAttemptEvent[]>();
  const sorted = sortStudyEventsChronologically(events);

  for (const ev of sorted) {
    if (ev.kind !== 'attempt') continue;
    if (isLegacyCopyAttempt(ev)) continue;
    const list = attemptsByItem.get(ev.itemId);
    if (list) {
      list.push(ev);
    } else {
      attemptsByItem.set(ev.itemId, [ev]);
    }
  }

  return computeWeakPointsFromAttempts(attemptsByItem);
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
export const REQUIRED_CLEAN_HITS_PER_ITEM = 3;

export interface ItemAssuranceDetail {
  independentCleanHits: number;
  lastCorrect: boolean;
  distinctExerciseTypes: string[];
  requiredHits: number;
  requiredModalities: number;
  isAssured: boolean;
  missingReasonsEs: string[];
}

export interface BlockAssuranceSummary {
  isBlockAssured: boolean;
  assuredCount: number;
  totalCount: number;
  requiredHitsPerItem: number;
  pendingItemIds: string[];
  itemStats: Record<string, ItemAssuranceDetail>;
}

/**
 * Calcula cuántas modalidades distintas admite un ítem según el motor de ejercicios
 * (2 si alterna P4/P2, P1/P2, P3/P1 o P5/P1; 1 si solo dispone de un tipo).
 */
export function getRequiredModalitiesForItem(itemId: string): number {
  const item = itemFor(itemId);
  if (!item) return 1;
  const firstType = chooseExerciseType(item, 1);
  const secondType = chooseExerciseType(item, 2, { lastExerciseType: firstType });
  return firstType !== secondType ? 2 : 1;
}

function resolveAttemptModalityKey(att: {
  exerciseType?: string;
  taskId?: string;
  modality?: string;
}): string | null {
  if (att.exerciseType && VALID_EXERCISE_TYPES.has(att.exerciseType)) {
    return att.exerciseType;
  }
  const suffixMatch = att.taskId?.match(/-(P[1-6])$/);
  if (suffixMatch?.[1]) {
    return suffixMatch[1];
  }
  if (att.modality) {
    return att.modality;
  }
  return null;
}

/**
 * Evalúa si todas las piezas de una lección están completamente aseguradas:
 * - Cada pieza debe acumular al menos 3 aciertos independientes limpios (sin pistas ni corrección).
 * - Si la pieza admite múltiples modalidades (p. ej. lectura y dictado), exige >= 2 modalidades distintas.
 * - El último intento registrado de cada pieza debe ser correcto.
 */
export function evaluateBlockAssurance(
  attempts: {
    itemId: string;
    correct: boolean;
    assisted?: boolean;
    correction?: boolean;
    exerciseType?: string;
    taskId?: string;
    modality?: string;
  }[],
  lessonItemIds: string[]
): BlockAssuranceSummary {
  const modalitiesByItem: Record<string, Set<string>> = {};
  const itemStats: Record<string, ItemAssuranceDetail> = {};

  for (const id of lessonItemIds) {
    modalitiesByItem[id] = new Set();
    itemStats[id] = {
      independentCleanHits: 0,
      lastCorrect: false,
      distinctExerciseTypes: [],
      requiredHits: REQUIRED_CLEAN_HITS_PER_ITEM,
      requiredModalities: getRequiredModalitiesForItem(id),
      isAssured: false,
      missingReasonsEs: []
    };
  }

  for (const att of attempts) {
    const stat = itemStats[att.itemId];
    if (!stat) continue;
    const isClean = att.correct && !att.assisted && !att.correction;
    if (isClean) {
      stat.independentCleanHits += 1;
      const modKey = resolveAttemptModalityKey(att);
      if (modKey) {
        modalitiesByItem[att.itemId]!.add(modKey);
      }
    }
    stat.lastCorrect = att.correct;
  }

  const pendingItemIds: string[] = [];
  let assuredCount = 0;

  for (const id of lessonItemIds) {
    const stat = itemStats[id]!;
    const modSet = modalitiesByItem[id]!;
    stat.distinctExerciseTypes = Array.from(modSet);

    const reasons: string[] = [];
    if (stat.independentCleanHits < stat.requiredHits) {
      reasons.push(
        `${stat.independentCleanHits}/${stat.requiredHits} aciertos limpios`
      );
    }
    if (stat.distinctExerciseTypes.length < stat.requiredModalities) {
      reasons.push(
        `falta variar modalidad (${stat.distinctExerciseTypes.length}/${stat.requiredModalities})`
      );
    }
    if (!stat.lastCorrect) {
      reasons.push('último intento pendiente o incorrecto');
    }

    stat.missingReasonsEs = reasons;
    stat.isAssured = reasons.length === 0;

    if (stat.isAssured) {
      assuredCount += 1;
    } else {
      pendingItemIds.push(id);
    }
  }

  return {
    isBlockAssured: pendingItemIds.length === 0,
    assuredCount,
    totalCount: lessonItemIds.length,
    requiredHitsPerItem: REQUIRED_CLEAN_HITS_PER_ITEM,
    pendingItemIds,
    itemStats
  };
}

/**
 * Selecciona hasta `limit` ítems de lecciones previas ya expuestas o completadas
 * para intercalarlos como puentes acumulativos, incluso cuando FSRS no tenga repasos vencidos.
 */
function selectSpiralBridgeItems(
  session: Session,
  currentLesson: Lesson,
  exposedIds: Set<string>,
  excludeIds: Set<string>,
  rng: () => number,
  limit = 3
): Array<{ item: Item; lesson: Lesson; reasonLabelEs: string }> {
  const currentLessonIdx = lessons.findIndex((l) => l.id === currentLesson.id);
  const completedSet = new Set(session.completedLessonIds);
  const currentSet = new Set(currentLesson.itemIds);

  // Ítems con los que las piezas actuales declaran comparación explícita
  const comparisonTargets = new Set<string>();
  for (const id of currentLesson.itemIds) {
    const it = itemFor(id);
    if (it?.comparison?.right?.jp) {
      comparisonTargets.add(it.comparison.right.jp);
    }
  }

  const cleanHitsByItem: Record<string, number> = {};
  for (const att of session.attempts) {
    if (att.correct && !att.assisted && !att.correction) {
      cleanHitsByItem[att.itemId] = (cleanHitsByItem[att.itemId] ?? 0) + 1;
    }
  }

  const candidates: Array<{
    item: Item;
    lesson: Lesson;
    score: number;
    tieBreaker: number;
    hasComparisonAffinity: boolean;
  }> = [];

  for (let lIdx = 0; lIdx < lessons.length; lIdx++) {
    const prevLesson = lessons[lIdx]!;
    if (prevLesson.id === currentLesson.id) continue;
    const isPriorOrder = currentLessonIdx >= 0 ? lIdx < currentLessonIdx : false;
    const isLessonCompleted = completedSet.has(prevLesson.id);
    if (!isPriorOrder && !isLessonCompleted) continue;

    for (const itemId of prevLesson.itemIds) {
      if (currentSet.has(itemId) || excludeIds.has(itemId)) continue;
      if (!isLessonCompleted && !exposedIds.has(itemId)) continue;

      const it = itemFor(itemId);
      if (!it) continue;

      const hits = cleanHitsByItem[itemId] ?? 0;
      const hasAffinity = comparisonTargets.has(it.jp);
      // Menor hits = mayor urgencia; afinidad visual y proximidad de lección suman prioridad
      const recencyBonus = Math.max(0, 5 - Math.abs((currentLessonIdx >= 0 ? currentLessonIdx : 1) - lIdx));
      const score = (hasAffinity ? 100 : 0) + recencyBonus * 3 - hits * 4;

      candidates.push({
        item: it,
        lesson: prevLesson,
        score,
        tieBreaker: rng(),
        hasComparisonAffinity: hasAffinity
      });
    }
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.tieBreaker - b.tieBreaker;
  });

  const chosen: Array<{ item: Item; lesson: Lesson; reasonLabelEs: string }> = [];
  const addedIds = new Set<string>();
  for (const cand of candidates) {
    if (addedIds.has(cand.item.id)) continue;
    addedIds.add(cand.item.id);
    chosen.push({
      item: cand.item,
      lesson: cand.lesson,
      reasonLabelEs: cand.hasComparisonAffinity
        ? 'Puente de contraste · bloque previo'
        : 'Puente acumulativo · bloque previo'
    });
    if (chosen.length >= limit) break;
  }

  return chosen;
}

/**
 * Genera una ronda de práctica adicional para repaso continuo o refuerzo de piezas pendientes:
 * - Si quedan pocas piezas pendientes (< 4), añade contraste del mismo bloque y puentes previos
 *   si ya existen ítems expuestos anteriores para evitar memoria ecoica.
 * - Baraja la ronda con el algoritmo anti-orden serial Gojūon evitando que la primera coincida con la última respondida.
 */
export function buildContinuationRoundCards(
  lesson: Lesson,
  targetItemIds: string[],
  lastItemId: string | null = null,
  rng: () => number = Math.random,
  exerciseSlotNumber: number = 4,
  bridgeItemIds: string[] = []
): AdaptiveDeckCard[] {
  const poolEntries: Array<{ itemId: string; isBridge: boolean }> = targetItemIds.map(
    (itemId) => ({ itemId, isBridge: false })
  );
  const includedIds = new Set(targetItemIds);

  if (poolEntries.length < 4 && lesson.itemIds.length >= 4) {
    const others = lesson.itemIds.filter((id) => !includedIds.has(id));
    for (const otherId of others) {
      poolEntries.push({ itemId: otherId, isBridge: false });
      includedIds.add(otherId);
      if (poolEntries.length >= 4) break;
    }
  }

  for (const bridgeId of bridgeItemIds) {
    if (includedIds.has(bridgeId)) continue;
    poolEntries.push({ itemId: bridgeId, isBridge: true });
    includedIds.add(bridgeId);
    if (poolEntries.length >= targetItemIds.length + 2) break;
  }

  const roundCards: AdaptiveDeckCard[] = [];
  for (const entry of poolEntries) {
    const it = itemFor(entry.itemId);
    if (!it) continue;
    const ownerLesson = entry.isBridge
      ? (lessons.find((l) => l.itemIds.includes(it.id)) ?? lesson)
      : lesson;

    roundCards.push({
      key: `${entry.isBridge ? 'bridge-' : 'cont-'}${it.id}-${exerciseSlotNumber}-${Math.random().toString(36).slice(2, 6)}`,
      item: it,
      lessonId: ownerLesson.id,
      stage: it.stage ?? ownerLesson.stage ?? 'Fundamentos',
      themeTitleEs: ownerLesson.title.trim(),
      phase: entry.isBridge ? 'review' : 'practice',
      badgeLabel: resolveCardBadgeLabel(it),
      isUntaughtKanji: false,
      reason: 'repaso',
      reasonLabelEs: entry.isBridge
        ? 'Puente acumulativo · refuerzo continuo'
        : `Refuerzo continuo · Vuelta ${exerciseSlotNumber}`,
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
    fsrsCardsByItemModality?: Record<string, ReplayedFsrsCardState>;
    fireImplicitCredits?: Record<string, number>;
  }
): AdaptiveDeckCard[] {
  const rng = createBatchRng(options?.shuffleSeed);
  const maxWeak = reviewPolicy.maxWeakPointsPerBatch ?? 2;
  const maxReviews = reviewPolicy.maxReviewsPerBatch ?? 4;
  const seenItemIds = new Set<string>();
  const practicedIds = new Set(session.attempts.map((a) => a.itemId));
  const exposedIds = new Set<string>(Object.keys(options?.exposedItemIds ?? {}));
  for (const id of practicedIds) exposedIds.add(id);

  const toBadge = (it: Item): CardBadgeLabel => resolveCardBadgeLabel(it);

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

  // 2. Repasos vencidos FSRS por (itemId, modality) ordenados por Descending Retrievability y con sibling burying diario
  const nowMs = Date.now();
  const modalityCards =
    options?.fsrsCardsByItemModality ??
    projectCardsByModalityFromSession(session, getFsrsRecoveryMode());
  const reviewQueue = buildReviewQueueFromCards(session, modalityCards);
  const overdueItemIds = new Set<string>();
  for (const group of reviewQueue.groups) {
    for (const st of group.items) {
      if (st.status === 'overdue') {
        overdueItemIds.add(st.item.id);
      }
    }
  }
  const totalOverdueCount = Math.max(reviewQueue.dueNow.length, overdueItemIds.size);
  const stageBand =
    lesson.stage === 'Fundamentos' ? 'F' : (lesson.stage ?? 'F');
  const freezeThreshold =
    MEMORY_POLICY.backlogFreezeThresholdByBand?.[stageBand] ??
    MEMORY_POLICY.backlogFreezeNewThreshold;
  const backlogFreezeNew = totalOverdueCount >= freezeThreshold;

  const studiedRecentlyByItem: Record<string, number> = {};
  for (const att of session.attempts) {
    const attMs = Date.parse(att.at);
    if (!Number.isFinite(attMs)) continue;
    const prevItemMs = studiedRecentlyByItem[att.itemId];
    if (prevItemMs === undefined || attMs > prevItemMs) {
      studiedRecentlyByItem[att.itemId] = attMs;
    }
    const attItem = itemFor(att.itemId);
    if (attItem?.jp) {
      const prevLemmaMs = studiedRecentlyByItem[attItem.jp];
      if (prevLemmaMs === undefined || attMs > prevLemmaMs) {
        studiedRecentlyByItem[attItem.jp] = attMs;
      }
    }
  }

  const orderedDue = orderBacklogByDescendingRetrievability(
    reviewQueue.dueNow.map((rev) => {
      const dueAtMs = rev.dueAt ? Date.parse(rev.dueAt) : nowMs;
      const lastMs = rev.lastReviewedAt ? Date.parse(rev.lastReviewedAt) : NaN;
      const elapsedDays = Number.isFinite(lastMs)
        ? Math.max(0, (nowMs - lastMs) / 86_400_000)
        : 0;
      const baseRetrievability =
        rev.stabilityDays > 0 && Number.isFinite(lastMs)
          ? Math.max(
              0,
              Math.min(
                1,
                Math.pow(
                  1 + (19 / 81) * (elapsedDays / Math.max(0.1, rev.stabilityDays)),
                  -0.5
                )
              )
            )
          : 0;
      // Crédito implícito FIRe acotado EXCLUSIVAMENTE a modalidad 'reading' como desempate suave de cola
      // (máx. +0.08 de recuperabilidad efectiva; nunca omite repasos ni muta estabilidad/reps/modalidades).
      const fireBoost =
        rev.modality === 'reading'
          ? Math.min(0.08, Math.max(0, options?.fireImplicitCredits?.[rev.item.id] ?? 0) * 0.08)
          : 0;
      const retrievability = Math.min(1, baseRetrievability + fireBoost);
      return {
        rev,
        itemId: rev.item.id,
        lemmaKey: rev.item.jp,
        retrievability,
        dueAtMs: Number.isFinite(dueAtMs) ? dueAtMs : nowMs
      };
    })
  );

  const { active: activeDueReviews } = applySiblingBurying(
    orderedDue,
    studiedRecentlyByItem,
    nowMs,
    MEMORY_POLICY.siblingBuryWindowHours
  );

  const effectiveMaxReviews = backlogFreezeNew
    ? Math.max(maxReviews, reviewPolicy.maxDailyRecommendedReviews ?? 12)
    : maxReviews;

  const dueReviewCards: AdaptiveDeckCard[] = [];
  for (const entry of activeDueReviews) {
    if (dueReviewCards.length >= effectiveMaxReviews) break;
    const rev = entry.rev;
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

  // 3. Ítems del paso actual (lesson.itemIds) con dosificación por micro-oleadas progresivas
  const cleanTitle = lesson.title.trim();
  const unexposedIds = backlogFreezeNew
    ? []
    : lesson.itemIds.filter((id) => !exposedIds.has(id));
  const alreadyExposedIds = lesson.itemIds.filter((id) => exposedIds.has(id));
  const hasTeaching = unexposedIds.length > 0;

  const makePracticeCard = (
    it: Item,
    slotNumber: number,
    waveLabelEs?: string
  ): AdaptiveDeckCard => {
    const isPracticed = practicedIds.has(it.id);
    return {
      key: `prac${slotNumber}-${it.id}`,
      item: it,
      lessonId: lesson.id,
      stage: it.stage ?? lesson.stage ?? 'Fundamentos',
      themeTitleEs: cleanTitle,
      phase: 'practice',
      badgeLabel: toBadge(it),
      isUntaughtKanji: false,
      reason: isPracticed ? 'repaso' : 'nuevo',
      reasonLabelEs:
        slotNumber === 1
          ? isPracticed
            ? 'Práctica del paso actual'
            : 'Recuperación escrita 1'
          : slotNumber === 2
            ? 'Recuperación escrita 2'
            : 'Consolidación distribuida 3',
      requeuedCount: 0,
      exerciseSlotNumber: slotNumber,
      waveLabelEs
    };
  };

  // Prioridad 3: Puentes acumulativos de lecciones previas ya vistas (siempre 2–3 cuando existen temas anteriores)
  const bridgeSelection = selectSpiralBridgeItems(
    session,
    lesson,
    exposedIds,
    seenItemIds,
    rng,
    3
  );
  const { active: activeBridgeSelection } = applySiblingBurying(
    bridgeSelection.map((entry) => ({
      entry,
      itemId: entry.item.id,
      lemmaKey: entry.item.jp
    })),
    studiedRecentlyByItem,
    nowMs,
    MEMORY_POLICY.siblingBuryWindowHours
  );
  const spiralBridgeCards: AdaptiveDeckCard[] = activeBridgeSelection.map(({ entry }, idx) => {
    seenItemIds.add(entry.item.id);
    return {
      key: `bridge-${entry.item.id}`,
      item: entry.item,
      lessonId: entry.lesson.id,
      stage: entry.item.stage ?? entry.lesson.stage ?? 'Fundamentos',
      themeTitleEs: entry.lesson.title.trim(),
      phase: 'review',
      badgeLabel: toBadge(entry.item),
      isUntaughtKanji: false,
      reason: 'repaso',
      reasonLabelEs: entry.reasonLabelEs,
      requeuedCount: 0,
      exerciseSlotNumber: (idx % 2) + 1
    };
  });

  // Mezclar puntos débiles, repasos vencidos y puentes acumulativos para intercalar en la práctica
  const extraCards = [...weakCards, ...dueReviewCards, ...spiralBridgeCards];
  const shuffledExtra = shufflePracticeCardsAntiSerial(extraCards, lesson.itemIds, null, rng);
  let extraIdx = 0;

  // Cuando hay backlog alto (>= backlogFreezeNewThreshold), congelar tarjetas nuevas y priorizar repasos
  if (backlogFreezeNew) {
    return shuffledExtra;
  }

  // Cuando todos los ítems ya fueron expuestos, mantener modo repaso mixto de 3 rondas intercaladas
  if (!hasTeaching) {
    const buildRound = (slot: number) =>
      lesson.itemIds
        .map((id) => itemFor(id))
        .filter((it): it is Item => Boolean(it))
        .map((it) => makePracticeCard(it, slot));

    const r1 = shufflePracticeCardsAntiSerial(buildRound(1), lesson.itemIds, null, rng);
    const r2 = shufflePracticeCardsAntiSerial(
      buildRound(2),
      lesson.itemIds,
      r1[r1.length - 1]?.item.id ?? null,
      rng
    );
    const r3 = shufflePracticeCardsAntiSerial(
      buildRound(3),
      lesson.itemIds,
      r2[r2.length - 1]?.item.id ?? null,
      rng
    );

    const combinedPractice: AdaptiveDeckCard[] = [];
    const practiceCardsPool = [...r1, ...r2, ...r3];
    for (let i = 0; i < practiceCardsPool.length; i++) {
      combinedPractice.push(practiceCardsPool[i]!);
      if ((i + 1) % 2 === 0 && extraIdx < shuffledExtra.length) {
        combinedPractice.push(shuffledExtra[extraIdx]!);
        extraIdx++;
      }
    }
    while (extraIdx < shuffledExtra.length) {
      combinedPractice.push(shuffledExtra[extraIdx]!);
      extraIdx++;
    }
    return combinedPractice;
  }

  // Modo aprendizaje progresivo por micro-oleadas (enseñar 2–3 ítems → practicarlos antes de avanzar)
  const unexposedItems = unexposedIds
    .map((id) => itemFor(id))
    .filter((it): it is Item => Boolean(it));
  const allUnexposedAreKana =
    unexposedItems.length > 0 &&
    unexposedItems.every((it) => classifyPieceType(it) === 'kana');
  const allUnexposedAreGrammar =
    unexposedItems.length > 0 &&
    unexposedItems.every((it) => it.kind === 'grammar');
  const waveSize = allUnexposedAreGrammar
    ? Math.max(
        1,
        (reviewPolicy as { teachingWaveSizeGrammar?: number }).teachingWaveSizeGrammar ?? 1
      )
    : allUnexposedAreKana
      ? Math.max(2, reviewPolicy.teachingWaveSizeKana ?? 3)
      : Math.max(2, reviewPolicy.teachingWaveSizeWord ?? 2);

  const waves: Item[][] = [];
  for (let i = 0; i < unexposedItems.length; i += waveSize) {
    waves.push(unexposedItems.slice(i, i + waveSize));
  }

  const deck: AdaptiveDeckCard[] = [];
  const deferredPracticeCards: AdaptiveDeckCard[] = [];
  let lastPracticeItemId: string | null = null;

  const pushPracticeWithExtras = (cards: AdaptiveDeckCard[], interleaveEvery = 2) => {
    for (let i = 0; i < cards.length; i++) {
      deck.push(cards[i]!);
      lastPracticeItemId = cards[i]!.item.id;
      if ((i + 1) % interleaveEvery === 0 && extraIdx < shuffledExtra.length) {
        deck.push(shuffledExtra[extraIdx]!);
        lastPracticeItemId = shuffledExtra[extraIdx]!.item.id;
        extraIdx++;
      }
    }
  };

  for (let wIdx = 0; wIdx < waves.length; wIdx++) {
    const waveItems = waves[wIdx]!;
    const waveLabel = waves.length > 1 ? `Ola ${wIdx + 1}/${waves.length}` : undefined;

    // 3a. Exposición acotada de esta micro-oleada en orden canónico exacto
    for (const it of waveItems) {
      const pType = classifyPieceType(it);
      deck.push({
        key: `teach-${it.id}`,
        item: it,
        lessonId: lesson.id,
        stage: it.stage ?? lesson.stage ?? 'Fundamentos',
        themeTitleEs: cleanTitle,
        phase: 'teaching',
        badgeLabel: toBadge(it),
        isUntaughtKanji: pType === 'kanji',
        reason: 'nuevo',
        reasonLabelEs: waveLabel ? `Primera exposición · ${waveLabel}` : 'Primera exposición',
        requeuedCount: 0,
        exerciseSlotNumber: 0,
        waveLabelEs: waveLabel
      });
    }

    const lastTaughtInWave = waveItems[waveItems.length - 1]?.id ?? null;
    const waveCanonOrder = waveItems.map((it) => it.id);

    if (waveItems.length >= 2) {
      const waveR1 = shufflePracticeCardsAntiSerial(
        waveItems.map((it) => makePracticeCard(it, 1, waveLabel)),
        waveCanonOrder,
        lastTaughtInWave,
        rng
      );
      const waveR1Last = waveR1[waveR1.length - 1]?.item.id ?? null;
      const waveR2 = shufflePracticeCardsAntiSerial(
        waveItems.map((it) => makePracticeCard(it, 2, waveLabel)),
        waveCanonOrder,
        waveR1Last,
        rng
      );
      pushPracticeWithExtras([...waveR1, ...waveR2], 3);
    } else if (waveItems.length === 1) {
      const single = waveItems[0]!;
      if (allUnexposedAreGrammar) {
        deck.push(makePracticeCard(single, 1, waveLabel));
        if (extraIdx < shuffledExtra.length) {
          deck.push(shuffledExtra[extraIdx]!);
          extraIdx++;
          deck.push(makePracticeCard(single, 2, waveLabel));
          lastPracticeItemId = single.id;
        } else {
          lastPracticeItemId = single.id;
          deferredPracticeCards.push(makePracticeCard(single, 2, waveLabel));
        }
      } else {
        // Para ola final de 1 pieza: intercalar puente si hay disponible antes de pedir slot 1 y diferir slot 2 a consolidación final
        if (extraIdx < shuffledExtra.length) {
          deck.push(shuffledExtra[extraIdx]!);
          lastPracticeItemId = shuffledExtra[extraIdx]!.item.id;
          extraIdx++;
        }
        const card1 = makePracticeCard(single, 1, waveLabel);
        deck.push(card1);
        lastPracticeItemId = single.id;
        deferredPracticeCards.push(makePracticeCard(single, 2, waveLabel));
      }
    }
  }

  // Incluir rondas 1–2 de ítems ya expuestos previamente si se reanudó una lección a mitad
  for (const id of alreadyExposedIds) {
    const it = itemFor(id);
    if (!it) continue;
    deferredPracticeCards.push(makePracticeCard(it, 1));
    deferredPracticeCards.push(makePracticeCard(it, 2));
  }

  // 3b. Consolidación mixta final (vuelta 3 de toda la lección + pendientes diferidos + puentes/repasos restantes)
  const consolidationCards: AdaptiveDeckCard[] = [
    ...deferredPracticeCards,
    ...lesson.itemIds
      .map((id) => itemFor(id))
      .filter((it): it is Item => Boolean(it))
      .map((it) => makePracticeCard(it, 3, waves.length > 1 ? 'Consolidación' : undefined))
  ];
  const shuffledConsolidation = shufflePracticeCardsAntiSerial(
    consolidationCards,
    lesson.itemIds,
    lastPracticeItemId,
    rng
  );
  pushPracticeWithExtras(shuffledConsolidation, 2);

  while (extraIdx < shuffledExtra.length) {
    deck.push(shuffledExtra[extraIdx]!);
    extraIdx++;
  }

  return deck;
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
  const defaultProfileId = resolveDefaultProfileId();
  const sorted = sortStudyEventsChronologically(events);
  const session = freshSession();
  // En una sesión reconstruida desde el registro, las presentaciones iniciales se pueblan desde exposiciones reales
  session.presentations = [];
  if (initialLessonId) {
    session.currentLessonId = initialLessonId;
  }

  const rawCardsByModality = new Map<
    string,
    {
      itemId: string;
      modality: FsrsModalityKey;
      card: Card;
      lastRating: DerivedFsrsRating;
      lastAt: string;
      directIndependentReps: number;
    }
  >();
  const attemptsByItem = new Map<string, StudyAttemptEvent[]>();
  const attemptCountsByItem: Record<string, number> = {};
  const lastExerciseByItem: Record<string, ExerciseType> = {};
  const exposedItemIds: Record<string, boolean> = {};
  const lastConfusedByItem: Record<string, string> = {};
  const fireImplicitCredits: Record<string, number> = {};
  const activeScheduler = getActiveStudyScheduler();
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
    const ev = normalizeStoredStudyEvent(rawEv, defaultProfileId);

    if (ev.kind === 'session_lifecycle') {
      session.currentLessonId = ev.lessonId;
      if (ev.action === 'complete' || ev.action === 'exit_midway') {
        const targetLesson = lessons.find((l) => l.id === ev.lessonId);
        const lessonItemIds = targetLesson?.itemIds ?? [];
        const masteredCount = lessonItemIds.filter((itemId) => {
          const indepAtts = session.attempts.filter(
            (a) => a.itemId === itemId && a.correct && !a.assisted && !a.correction
          );
          return (
            indepAtts.length >= MIN_MASTERY_INDEPENDENT_HITS &&
            countDistinctIndependentDays(indepAtts) >= MIN_MASTERY_DISTINCT_DAYS
          );
        }).length;
        const requiredIndep = targetLesson
          ? Math.max(1, Math.ceil(targetLesson.itemIds.length * 0.8))
          : 1;
        if (masteredCount >= requiredIndep) {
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

    const itemAttemptList = attemptsByItem.get(ev.itemId);
    if (itemAttemptList) {
      itemAttemptList.push(ev);
    } else {
      attemptsByItem.set(ev.itemId, [ev]);
    }

    const exType = ev.exerciseType as ExerciseType | 'HW';
    const isHandwriting = exType === 'HW';
    session.currentLessonId = ev.lessonId;
    exposedItemIds[ev.itemId] = true;
    attemptCountsByItem[ev.itemId] = (attemptCountsByItem[ev.itemId] ?? 0) + 1;
    if (!isHandwriting) {
      lastExerciseByItem[ev.itemId] = exType;
    }

    // Sanitizar latencia cruda según reglas de la Parte 4.1
    const sanitizedLatency = isHandwriting
      ? { msHastaPrimeraTecla: null, msEscritura: null, totalValidLatencyMs: null }
      : sanitizeAttemptLatencies(
          ev.msHastaPrimeraTecla,
          ev.msEscritura,
          ev.pestañaOcultaDurante
        );

    // Parte 2: La mediana de latencia para "Easy" se calcula por (pieceType, exerciseType); HW no usa latencia para Easy
    const bucketKey = isHandwriting ? `${ev.pieceType}:HW` : latencyBucketKey(ev.pieceType, exType);
    const priorForExercise = validLatenciesByExercise[bucketKey] ?? [];

    const derivedRating = isHandwriting
      ? (!ev.correct || ev.usedReveal || ev.isSecondAttemptInCard ? 'Again' : 'Good')
      : deriveVersionedAttemptRating({
          correct: ev.correct,
          usedReveal: ev.usedReveal,
          isSecondAttemptInCard: Boolean(ev.isSecondAttemptInCard),
          totalValidLatencyMs: sanitizedLatency.totalValidLatencyMs,
          priorValidLatenciesForType: priorForExercise,
          versionPolitica: ev.versionPolitica ?? CURRENT_POLICY_VERSION
        });

    if (!isHandwriting && ev.correct && sanitizedLatency.totalValidLatencyMs !== null) {
      priorForExercise.push(sanitizedLatency.totalValidLatencyMs);
      validLatenciesByExercise[bucketKey] = priorForExercise;
      validLatenciesByType[ev.pieceType]?.push(sanitizedLatency.totalValidLatencyMs);
    }

    if (ev.confusedWithItemId) {
      lastConfusedByItem[ev.itemId] = ev.confusedWithItemId;
    } else if (ev.correct && !ev.usedReveal && !ev.isSecondAttemptInCard) {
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
        isHandwriting
          ? 'kana'
          : ev.expectedScript === 'romaji'
            ? 'romaji'
            : ev.expectedScript === 'spanish'
              ? 'meaning'
              : ev.pieceType === 'frase'
                ? 'sentence'
                : 'kana',
      modality: isHandwriting
        ? 'handwriting'
        : ev.cueKind === 'audio'
          ? 'listening'
          : 'keyboard',
      prompt: ev.expected,
      answer: ev.normalizedGiven,
      expected: ev.expected,
      given: ev.normalizedGiven,
      correct: ev.correct,
      assisted: ev.usedReveal || Boolean(ev.isSecondAttemptInCard),
      correction: Boolean(ev.isSecondAttemptInCard),
      exerciseType: exType,
      rating: derivedRating,
      at: ev.at
    };
    session.attempts.push(attempt);

    // Actualizar tarjeta FSRS determinista AISLADA por (itemId, modality).
    // - Si !correct o usedReveal === true: SIEMPRE ejecutar scheduler.next con Rating.Again,
    //   incluso si la tarjeta ya existe, para registrar el lapso y evitar estabilidad fantasma.
    // - Si es un reintento limpio reencolado en la misma tanda (isSecondAttemptInCard && correct && !usedReveal):
    //   se separa de usedReveal y no avanza estabilidad positiva (solo inicializa en Again si no existía).
    const reviewDate = new Date(ev.at);
    const fsrsModality = exerciseTypeToFsrsModality(exType);
    const modKey = modalityCardKey(ev.itemId, fsrsModality);
    const existing = rawCardsByModality.get(modKey);
    const baseCard = existing ? existing.card : createEmptyCard(reviewDate);
    const isRequeuedCleanRetry = ev.correct && !ev.usedReveal && Boolean(ev.isSecondAttemptInCard);
    const mustRecordAgain = !ev.correct || ev.usedReveal;
    const isIndependentClean = ev.correct && !ev.usedReveal && !ev.isSecondAttemptInCard;
    if (mustRecordAgain || !isRequeuedCleanRetry || !existing) {
      const rating = toTsFsrsRating(
        mustRecordAgain || isRequeuedCleanRetry ? 'Again' : derivedRating
      );
      const outcome = activeScheduler.next(baseCard, reviewDate, rating);
      rawCardsByModality.set(modKey, {
        itemId: ev.itemId,
        modality: fsrsModality,
        card: outcome.card,
        lastRating: mustRecordAgain || isRequeuedCleanRetry ? 'Again' : derivedRating,
        lastAt: ev.at,
        directIndependentReps:
          (existing?.directIndependentReps ?? 0) + (isIndependentClean ? 1 : 0)
      });
    }

    // Crédito implícito FIRe (estrictamente aislado a 'reading', nunca cruza hacia 'listening'/'production')
    const fireEdges = getLoadedFireEdges();
    const fireMod = fsrsModalityToFireModality(fsrsModality);
    if (isIndependentClean && fireMod === 'reading' && fireEdges.length > 0) {
      const ancestorStates: Record<string, { directIndependentReps: number; retrievability: number }> = {};
      for (const entry of rawCardsByModality.values()) {
        if (fsrsModalityToFireModality(entry.modality) !== 'reading') continue;
        const elapsedDays = Math.max(
          0,
          (reviewDate.getTime() - Date.parse(entry.lastAt)) / 86_400_000
        );
        const r =
          entry.card.stability > 0
            ? Math.pow(1 + (19 / 81) * (elapsedDays / Math.max(0.1, entry.card.stability)), -0.5)
            : 0;
        const prev = ancestorStates[entry.itemId];
        if (!prev || entry.directIndependentReps > prev.directIndependentReps) {
          ancestorStates[entry.itemId] = {
            directIndependentReps: entry.directIndependentReps,
            retrievability: r
          };
        }
      }
      const credits = computeFireImplicitCredits(
        {
          itemId: ev.itemId,
          modality: fireMod,
          correct: true,
          assisted: false,
          correction: false
        },
        fireEdges,
        ancestorStates
      );
      for (const [toId, credit] of Object.entries(credits)) {
        fireImplicitCredits[toId] = Number(
          Math.min(1, (fireImplicitCredits[toId] ?? 0) + credit).toFixed(4)
        );
      }
    }
  }

  for (const lesson of lessons) {
    const masteredCount = lesson.itemIds.filter((itemId) => {
      const indepAtts = session.attempts.filter(
        (a) => a.itemId === itemId && a.correct && !a.assisted && !a.correction
      );
      return (
        indepAtts.length >= MIN_MASTERY_INDEPENDENT_HITS &&
        countDistinctIndependentDays(indepAtts) >= MIN_MASTERY_DISTINCT_DAYS
      );
    }).length;
    if (masteredCount >= Math.max(1, Math.ceil(lesson.itemIds.length * 0.8))) {
      completedLessonsSet.add(lesson.id);
    }
  }

  session.completedLessonIds = Array.from(completedLessonsSet);

  const fsrsCardsByItemModality: Record<string, ReplayedFsrsCardState> = {};
  const fsrsCards: Record<string, ReplayedFsrsCardState> = {};
  for (const [modKey, entry] of rawCardsByModality.entries()) {
    const projected: ReplayedFsrsCardState = {
      itemId: entry.itemId,
      stabilityDays: Number(entry.card.stability.toFixed(4)),
      difficulty: Number(entry.card.difficulty.toFixed(4)),
      reps: entry.card.reps,
      lapses: entry.card.lapses,
      lastRating: entry.lastRating,
      lastReviewIso: entry.lastAt,
      dueIso: entry.card.due.toISOString()
    };
    fsrsCardsByItemModality[modKey] = projected;

    // Resumen agregado conservador por ítem: mínima estabilidad entre modalidades practicadas (nunca máxima)
    const prevAgg = fsrsCards[entry.itemId];
    if (!prevAgg || projected.stabilityDays < prevAgg.stabilityDays) {
      fsrsCards[entry.itemId] = projected;
    }
  }

  const weakPoints = computeWeakPointsFromAttempts(attemptsByItem);

  return {
    session,
    fsrsCards,
    fsrsCardsByItemModality,
    fireImplicitCredits,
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
const dbOpenPromiseCache = new Map<
  string,
  { factory: IDBFactory; promise: Promise<IDBDatabase> }
>();
let activeFlushPromise: Promise<void> | null = null;
let lifecycleListenersRegistered = false;

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function dbCacheKey(dbName: string, version: number): string {
  return `${dbName}:${version}`;
}

function clearCachedEventsDb(key: string, targetPromise?: Promise<IDBDatabase>): void {
  const current = dbOpenPromiseCache.get(key);
  if (!current) return;
  if (!targetPromise || current.promise === targetPromise) {
    dbOpenPromiseCache.delete(key);
  }
}

function openEventsDb(
  dbName: string = IDB_DATABASE_NAME,
  version: number = STUDY_LOG_SCHEMA_VERSION
): Promise<IDBDatabase> {
  const factory = indexedDB;
  const key = dbCacheKey(dbName, version);
  const cached = dbOpenPromiseCache.get(key);
  if (cached && cached.factory === factory) {
    return cached.promise;
  }
  if (cached && cached.factory !== factory) {
    dbOpenPromiseCache.delete(key);
  }

  let syncFailed = false;
  let assignedPromise: Promise<IDBDatabase> | undefined;

  const openPromise = new Promise<IDBDatabase>((resolve, reject) => {
    let req: IDBOpenDBRequest;
    try {
      req = factory.open(dbName, version);
    } catch (err) {
      syncFailed = true;
      reject(err instanceof Error ? err : new Error('No se pudo abrir IndexedDB'));
      return;
    }

    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        const store = db.createObjectStore(IDB_STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_at', 'at', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        clearCachedEventsDb(key, assignedPromise);
      };
      db.onversionchange = () => {
        clearCachedEventsDb(key, assignedPromise);
        try {
          db.close();
        } catch {
          // Ignorar si la conexión ya se estaba cerrando
        }
      };
      resolve(db);
    };
    req.onerror = () => {
      clearCachedEventsDb(key, assignedPromise);
      reject(req.error ?? new Error('No se pudo abrir IndexedDB'));
    };
  });

  assignedPromise = openPromise;
  if (!syncFailed) {
    dbOpenPromiseCache.set(key, { factory, promise: openPromise });
  }
  return openPromise;
}

async function withEventsDb<T>(operation: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const key = dbCacheKey(IDB_DATABASE_NAME, STUDY_LOG_SCHEMA_VERSION);
  const db = await openEventsDb();
  try {
    return await operation(db);
  } catch (err) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'name' in err &&
      (err as { name?: unknown }).name === 'InvalidStateError'
    ) {
      clearCachedEventsDb(key);
      const reopenedDb = await openEventsDb();
      return operation(reopenedDb);
    }
    throw err;
  }
}

function matchesProfileFilter(
  ev: { profileId?: string },
  profileId: string | undefined,
  defaultId: string
): boolean {
  if (!profileId) return true;
  if (ev.profileId === profileId) return true;
  return (
    (profileId === defaultId || profileId === 'perfil-principal') &&
    (!ev.profileId || ev.profileId === 'default' || ev.profileId === 'perfil-principal')
  );
}

async function writeEventsBatchToIdb(rawEvents: StudyLogEvent[]): Promise<StudyLogEvent[]> {
  if (rawEvents.length === 0) return [];
  const defaultProfileId = resolveDefaultProfileId();
  const normalizedEvents = rawEvents.map((ev) =>
    normalizeStoredStudyEvent(ev, defaultProfileId)
  );

  for (const event of normalizedEvents) {
    memoryEventsFallback.set(event.id, event);
  }
  if (!hasIndexedDb()) return normalizedEvents;

  await withEventsDb(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
        const store = tx.objectStore(IDB_STORE_NAME);
        for (const event of normalizedEvents) {
          store.put(event);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error('Error al escribir evento en IndexedDB'));
        tx.onabort = () =>
          reject(tx.error ?? new Error('Transacción abortada en IndexedDB'));
      })
  );

  return normalizedEvents;
}

export function flushPendingStudyEvents(): Promise<void> {
  if (activeFlushPromise) {
    return activeFlushPromise.then(() => {
      if (pendingFlushQueue.length > 0) {
        return flushPendingStudyEvents();
      }
    });
  }
  if (pendingFlushQueue.length === 0) {
    return Promise.resolve();
  }

  let run!: Promise<void>;
  run = (async () => {
    try {
      while (pendingFlushQueue.length > 0) {
        const batch = pendingFlushQueue.splice(0, pendingFlushQueue.length);
        try {
          await writeEventsBatchToIdb(batch);
        } catch (err) {
          pendingFlushQueue.unshift(...batch);
          throw err;
        }
      }
    } finally {
      if (activeFlushPromise === run) {
        activeFlushPromise = null;
      }
    }
  })();

  activeFlushPromise = run;
  return run;
}

export function registerPageVisibilityFlush(onHiddenCallback?: () => void): void {
  if (lifecycleListenersRegistered || typeof window === 'undefined') return;
  lifecycleListenersRegistered = true;

  const flushNow = () => {
    if (onHiddenCallback) {
      onHiddenCallback();
    }
    void flushPendingStudyEvents().catch(() => {});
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

export async function appendStudyEventsBatch(
  rawEvents: StudyLogEvent[],
  targetProfileId?: string
): Promise<StudyLogEvent[]> {
  if (rawEvents.length > 0) {
    const defaultProfileId = resolveDefaultProfileId();
    const prepared = rawEvents.map((ev) =>
      normalizeStoredStudyEvent(
        targetProfileId ? { ...ev, profileId: targetProfileId } : ev,
        defaultProfileId
      )
    );
    await writeEventsBatchToIdb(prepared);
  }
  return loadAllStudyEvents(targetProfileId);
}

export async function loadAllStudyEvents(profileId?: string): Promise<StudyLogEvent[]> {
  const defaultId = resolveDefaultProfileId();

  const readFromFallback = (): StudyLogEvent[] => {
    const list: StudyLogEvent[] = [];
    for (const ev of memoryEventsFallback.values()) {
      const normalized = normalizeStoredStudyEvent(ev, defaultId);
      if (matchesProfileFilter(normalized, profileId, defaultId)) {
        list.push(normalized);
      }
    }
    return sortStudyEventsChronologically(list);
  };

  if (!hasIndexedDb()) {
    return readFromFallback();
  }

  try {
    const rows = await withEventsDb(
      (db) =>
        new Promise<StudyLogEvent[]>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE_NAME, 'readonly');
          const store = tx.objectStore(IDB_STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result as StudyLogEvent[]) ?? []);
          req.onerror = () =>
            reject(req.error ?? new Error('No se pudieron leer los eventos de IndexedDB'));
        })
    );

    const matchingRows: StudyLogEvent[] = [];
    for (const rawRow of rows) {
      const normalized = normalizeStoredStudyEvent(rawRow, defaultId);
      memoryEventsFallback.set(normalized.id, normalized);
      if (matchesProfileFilter(normalized, profileId, defaultId)) {
        matchingRows.push(normalized);
      }
    }
    return sortStudyEventsChronologically(matchingRows);
  } catch {
    return readFromFallback();
  }
}

export function serializeStudyLogToJson(
  events: StudyLogEvent[],
  profileId: string = resolveDefaultProfileId()
): string {
  const defaultId = resolveDefaultProfileId();
  const normalizedEvents = events.map((ev) => normalizeStoredStudyEvent(ev, defaultId));
  const payload: ExportedStudyLogPayload = {
    format: 'shirube-append-log',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    profileId,
    eventsCount: normalizedEvents.length,
    events: normalizedEvents
  };
  return JSON.stringify(payload);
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

  const defaultId = resolveDefaultProfileId();
  const normalizedEvents: StudyLogEvent[] = [];
  for (const ev of parsed.events) {
    if (!ev || typeof ev.id !== 'string' || typeof ev.at !== 'string') {
      throw new Error('Evento corrupto dentro del archivo JSON.');
    }
    normalizedEvents.push(
      normalizeStoredStudyEvent(
        targetProfileId ? { ...ev, profileId: targetProfileId } : ev,
        defaultId
      )
    );
  }

  await writeEventsBatchToIdb(normalizedEvents);
  return loadAllStudyEvents(targetProfileId);
}

export async function clearAllStudyEvents(profileId?: string): Promise<StudyLogEvent[]> {
  const defaultId = resolveDefaultProfileId();
  if (!profileId) {
    memoryEventsFallback.clear();
  } else {
    for (const [id, ev] of memoryEventsFallback.entries()) {
      if (matchesProfileFilter(ev, profileId, defaultId)) {
        memoryEventsFallback.delete(id);
      }
    }
  }
  if (!hasIndexedDb()) return [];
  try {
    await withEventsDb(
      (db) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
          const store = tx.objectStore(IDB_STORE_NAME);
          if (!profileId) {
            store.clear();
          } else {
            const getAllReq = store.getAll();
            getAllReq.onsuccess = () => {
              const all = (getAllReq.result as StudyLogEvent[]) ?? [];
              for (const ev of all) {
                const norm = normalizeStoredStudyEvent(ev, defaultId);
                if (matchesProfileFilter(norm, profileId, defaultId)) {
                  store.delete(ev.id);
                }
              }
            };
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () =>
            reject(tx.error ?? new Error('No se pudo limpiar IndexedDB'));
          tx.onabort = () =>
            reject(tx.error ?? new Error('Limpieza de IndexedDB abortada'));
        })
    );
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
