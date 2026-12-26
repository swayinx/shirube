import { createEmptyCard, Rating, type Card, type Grade } from 'ts-fsrs';
import {
  applySiblingBurying,
  computeFireImplicitCredits,
  orderBacklogByDescendingRetrievability,
  type FireEdge,
  type FireModality
} from '../course/fire-propagation';
import {
  computeSiblingDueEffectiveIsoMap,
  createShirubeScheduler,
  evaluateLeechStatus,
  getCachedSchedulerForModality,
  getModalityPriorityRank,
  getSchedulerForModality,
  MEMORY_POLICY,
  updateRecentLapseTimestamps,
  type FsrsModalityKey,
  type SiblingDispersionEntry
} from '../course/fsrs-scheduler';
import {
  itemFor,
  items,
  lessonFor,
  lessons,
  onCatalogHydrated,
  type Item,
  type Lesson,
  type StageId
} from '../course/catalog';
import reviewPolicy from '../course/review-policy.json';
import practicePolicy from '../course/practice-policy.json';
import {
  getEffectivePrerequisiteLessonIds,
  MIN_MASTERY_DISTINCT_DAYS,
  MIN_MASTERY_INDEPENDENT_HITS,
  MIN_MASTERY_STABILITY_DAYS
} from '../course/eligibility';
import {
  enforceDeckPrerequisiteInvariants,
  getItemComponentPrerequisiteIds,
  getLessonOrderIndex,
  getPrimaryLessonForItem,
  isItemEligibleForReviewInLesson
} from '../course/prerequisite-graph';
import {
  buildReviewQueueFromCards,
  getSuspendedLeechCards,
  projectCardsByModalityFromSession,
  type SuspendedLeechCard
} from '../course/reviews';

export { getSuspendedLeechCards, type SuspendedLeechCard };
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

const EMPTY_RECENT_LAPSE_TIMESTAMPS: readonly string[] = Object.freeze([]);
const EMPTY_RECENT_LAPSE_MS: readonly number[] = Object.freeze([]);
const RECENT_LAPSE_WINDOW_MS =
  Math.max(1, MEMORY_POLICY.leechPolicy?.recentLapsesWindowDays ?? 30) * 86_400_000;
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
  action: 'start' | 'complete' | 'exit_midway' | 'reset';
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
  leechSuspended?: boolean;
  recentLapseTimestamps?: string[];
  dueEffectiveAt?: string;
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

export type { FsrsModalityKey };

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
let fireEdgesReadingFromIds: Set<string> | null = null;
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
        const fromIds = new Set<string>();
        for (const edge of edges) {
          if (edge.modality === 'reading' && edge.weight > 0 && !edge.opaqueCompound && !edge.irregular) {
            fromIds.add(edge.fromId);
          }
        }
        fireEdgesReadingFromIds = fromIds;
        return edges;
      })
      .catch(() => {
        fireEdgesCache = [];
        fireEdgesReadingFromIds = new Set<string>();
        return fireEdgesCache;
      });
  }
  return fireEdgesLoadPromise;
}

export function getLoadedFireEdges(): FireEdge[] {
  return fireEdgesCache ?? [];
}

const LESSON_INDEX_BY_ID = new Map<string, number>();
const LESSONS_BY_ITEM_ID = new Map<string, Lesson[]>();
const ITEM_IDS_BY_JP = new Map<string, string[]>();

function rebuildStudyEventCatalogIndexes(): void {
  LESSON_INDEX_BY_ID.clear();
  LESSONS_BY_ITEM_ID.clear();
  ITEM_IDS_BY_JP.clear();

  lessons.forEach((lesson, idx) => {
    LESSON_INDEX_BY_ID.set(lesson.id, idx);
    for (const itemId of lesson.itemIds) {
      const list = LESSONS_BY_ITEM_ID.get(itemId);
      if (list) {
        list.push(lesson);
      } else {
        LESSONS_BY_ITEM_ID.set(itemId, [lesson]);
      }
    }
  });

  for (const candidate of items) {
    if (!candidate.jp) continue;
    const list = ITEM_IDS_BY_JP.get(candidate.jp);
    if (list) {
      list.push(candidate.id);
    } else {
      ITEM_IDS_BY_JP.set(candidate.jp, [candidate.id]);
    }
  }
}

rebuildStudyEventCatalogIndexes();
onCatalogHydrated(rebuildStudyEventCatalogIndexes);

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
  } catch (_err) {
    // Ignorar errores de almacenamiento restringido
  }
}

const normalScheduler = createShirubeScheduler(reviewPolicy.fsrsRequestRetention);
const recoveryScheduler = createShirubeScheduler(MEMORY_POLICY.recoveryRetention);

export function getActiveStudyScheduler(
  recoveryMode: boolean = getFsrsRecoveryMode(),
  modality?: FsrsModalityKey
) {
  if (modality) {
    return getSchedulerForModality(modality, { recoveryMode });
  }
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

function compareStudyEventsChronologically(
  a: { at: string; id: string },
  b: { at: string; id: string }
): number {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

function sortStudyEventsChronologically<T extends { at: string; id: string }>(
  events: readonly T[]
): T[] {
  for (let i = 1; i < events.length; i++) {
    if (compareStudyEventsChronologically(events[i - 1]!, events[i]!) > 0) {
      return [...events].sort(compareStudyEventsChronologically);
    }
  }
  return events as T[];
}

function sliceEventsAfterLastReset<T extends StudyLogEvent>(events: readonly T[]): T[] {
  let lastResetIdx = -1;
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i]!;
    if (ev.kind === 'session_lifecycle' && ev.action === 'reset') {
      lastResetIdx = i;
      break;
    }
  }
  return lastResetIdx >= 0 ? events.slice(lastResetIdx + 1) : (events as T[]);
}

/**
 * Cuenta únicamente los eventos activos posteriores al último tombstone `action: 'reset'`.
 */
export function countActiveStudyEvents(events: readonly StudyLogEvent[]): number {
  if (events.length === 0) return 0;
  const sorted = sortStudyEventsChronologically(events);
  return sliceEventsAfterLastReset(sorted).length;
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

function toTsFsrsRating(derived: DerivedFsrsRating): Grade {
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
  normalizedGiven: string,
  allowedItemIds?: ReadonlySet<string>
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
    if (allowedItemIds && !allowedItemIds.has(candidate.id)) continue;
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

function findContrastCandidateId(item: Item): string | null {
  if (!item.comparison) return null;
  const rightIds = item.comparison.right.jp ? ITEM_IDS_BY_JP.get(item.comparison.right.jp) : undefined;
  if (rightIds) {
    const match = rightIds.find((id) => id !== item.id);
    if (match) return match;
  }
  const leftIds = item.comparison.left.jp ? ITEM_IDS_BY_JP.get(item.comparison.left.jp) : undefined;
  if (leftIds) {
    const match = leftIds.find((id) => id !== item.id);
    if (match) return match;
  }
  return null;
}

function computeWeakPointForItem(
  itemId: string,
  itemAttempts: StudyAttemptEvent[]
): WeakPointEntry | null {
  const windowSize = reviewPolicy.weakPointRecentAttemptsWindow ?? 6;
  const minAgain = reviewPolicy.weakPointMinAgainCount ?? 3;
  const minConfusion = reviewPolicy.weakPointMinConfusionCount ?? 2;
  const item = itemFor(itemId);
  if (!item || itemAttempts.length === 0) return null;

  const recent = itemAttempts.slice(-windowSize);
  let againCountInWindow = 0;
  for (let i = 0; i < recent.length; i++) {
    if (!recent[i]!.correct) againCountInWindow++;
  }

  let trailingCleanStreak = 0;
  for (let i = itemAttempts.length - 1; i >= 0; i--) {
    const att = itemAttempts[i]!;
    if (att.correct && !att.usedReveal && !att.isSecondAttemptInCard) {
      trailingCleanStreak++;
    } else {
      break;
    }
  }

  if (trailingCleanStreak >= 3 && againCountInWindow < minAgain) {
    return null;
  }

  const confusionCounts = new Map<string, number>();
  for (let i = 0; i < itemAttempts.length; i++) {
    const cId = itemAttempts[i]!.confusedWithItemId;
    if (cId) {
      confusionCounts.set(cId, (confusionCounts.get(cId) ?? 0) + 1);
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

  if (!isConfusionWeak && !isAgainWeak) return null;

  const lesson = LESSONS_BY_ITEM_ID.get(item.id)?.[0] ?? lessons[0]!;
  const fallbackContrastId = topConfusedId ?? findContrastCandidateId(item);
  const confusedItem = fallbackContrastId ? itemFor(fallbackContrastId) ?? null : null;

  const reasonLabelEs = isConfusionWeak && confusedItem
    ? `confundes ${item.jp} con ${confusedItem.jp}, ${topConfusionCount} veces`
    : `${againCountInWindow} fallos en los últimos ${recent.length} intentos`;

  return {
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
  };
}

function computeWeakPointsFromAttempts(
  attemptsByItem: Map<string, StudyAttemptEvent[]>
): WeakPointEntry[] {
  const weakPoints: WeakPointEntry[] = [];
  for (const [itemId, itemAttempts] of attemptsByItem.entries()) {
    const entry = computeWeakPointForItem(itemId, itemAttempts);
    if (entry) {
      weakPoints.push(entry);
    }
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
 * (2 si alterna P4/P2, P1/P2, P3/P1 o P5/P1; 1 si solo dispone de un tipo o si las
 * modalidades derivadas están aún bloqueadas por estabilidad FSRS).
 */
export function getRequiredModalitiesForItem(
  itemId: string,
  fsrsCardsByItemModality?: Record<string, { stabilityDays: number }>
): number {
  const item = itemFor(itemId);
  if (!item) return 1;
  const opts = fsrsCardsByItemModality
    ? { fsrsCardsByItemModality, stage: item.stage }
    : undefined;
  const firstType = chooseExerciseType(item, 1, opts);
  const secondType = chooseExerciseType(item, 2, {
    ...opts,
    lastExerciseType: firstType
  });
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
  lessonItemIds: string[],
  fsrsCardsByItemModality?: Record<string, { stabilityDays: number }>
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
      requiredModalities: getRequiredModalitiesForItem(id, fsrsCardsByItemModality),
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
    if (!isPriorOrder) continue;

    for (const itemId of prevLesson.itemIds) {
      if (currentSet.has(itemId) || excludeIds.has(itemId)) continue;
      if (!exposedIds.has(itemId)) continue;
      if (!isItemEligibleForReviewInLesson(itemId, currentLesson, session, exposedIds)) continue;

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
  bridgeItemIds: string[] = [],
  exposedIds?: ReadonlySet<string>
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

  const lessonOrder = getLessonOrderIndex(lesson.id);
  for (const bridgeId of bridgeItemIds) {
    if (includedIds.has(bridgeId)) continue;
    const ownerLesson = getPrimaryLessonForItem(bridgeId);
    const ownerOrder = ownerLesson ? getLessonOrderIndex(ownerLesson.id) : -1;
    if (!ownerLesson || lessonOrder < 0 || ownerOrder < 0 || ownerOrder >= lessonOrder) {
      continue;
    }
    if (exposedIds && !exposedIds.has(bridgeId)) {
      continue;
    }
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
    const hasClosedComponents = (id: string): boolean =>
      getItemComponentPrerequisiteIds(id).every((prereqId) => exposedIds.has(prereqId));
    const weakDeck: AdaptiveDeckCard[] = [];
    for (const wp of weakPoints) {
      if (seenItemIds.has(wp.item.id)) continue;
      if (!exposedIds.has(wp.item.id) || !hasClosedComponents(wp.item.id)) continue;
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
        const pairLesson =
          getPrimaryLessonForItem(wp.confusedWithItem.id) ??
          lessons.find((l) => l.itemIds.includes(wp.confusedWithItem!.id)) ??
          lesson;
        if (
          !exposedIds.has(wp.confusedWithItem.id) ||
          !hasClosedComponents(wp.confusedWithItem.id) ||
          !isItemEligibleForReviewInLesson(wp.confusedWithItem.id, pairLesson, session, exposedIds)
        ) {
          continue;
        }
        seenItemIds.add(wp.confusedWithItem.id);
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
    if (!isItemEligibleForReviewInLesson(wp.item.id, lesson, session, exposedIds)) continue;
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
      if (!isItemEligibleForReviewInLesson(wp.confusedWithItem.id, lesson, session, exposedIds)) {
        continue;
      }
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
  const eligibleOverdueItemIds = new Set<string>();
  for (const group of reviewQueue.groups) {
    for (const st of group.items) {
      if (
        st.status === 'overdue' &&
        isItemEligibleForReviewInLesson(st.item.id, lesson, session, exposedIds)
      ) {
        eligibleOverdueItemIds.add(st.item.id);
      }
    }
  }
  const eligibleDueNow = reviewQueue.dueNow.filter((rev) =>
    isItemEligibleForReviewInLesson(rev.item.id, lesson, session, exposedIds)
  );
  const totalOverdueCount = Math.max(eligibleDueNow.length, eligibleOverdueItemIds.size);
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
    eligibleDueNow.map((rev) => {
      const effectiveDueIso = rev.dueEffectiveAt ?? rev.dueAt;
      const dueAtMs = effectiveDueIso ? Date.parse(effectiveDueIso) : nowMs;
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
        dueAtMs: Number.isFinite(dueAtMs) ? dueAtMs : nowMs,
        modalityPriority: getModalityPriorityRank(rev.fsrsModality ?? rev.modality)
      };
    })
  );

  // Priorizar modalidades productivas sobre receptivas cuando dos hermanos coinciden en el mismo día
  const bestByItemDay = new Map<string, (typeof orderedDue)[number]>();
  for (const entry of orderedDue) {
    const dayKey = `${entry.itemId}::${Math.floor(entry.dueAtMs / 86_400_000)}`;
    const prev = bestByItemDay.get(dayKey);
    if (
      !prev ||
      entry.modalityPriority < prev.modalityPriority ||
      (entry.modalityPriority === prev.modalityPriority && entry.retrievability > prev.retrievability)
    ) {
      bestByItemDay.set(dayKey, entry);
    }
  }
  const siblingFilteredDue = orderedDue.filter((entry) => {
    const dayKey = `${entry.itemId}::${Math.floor(entry.dueAtMs / 86_400_000)}`;
    return bestByItemDay.get(dayKey) === entry;
  });

  const { active: activeDueReviews } = applySiblingBurying(
    siblingFilteredDue,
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
    if (!isItemEligibleForReviewInLesson(it.id, lesson, session, exposedIds)) continue;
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
    return enforceDeckPrerequisiteInvariants(shuffledExtra, lesson, session, exposedIds);
  }

  // Cuando todos los ítems ya fueron expuestos, mantener modo repaso mixto acotado al tope de ronda
  // (practice-policy.json: 12 para F/N5/N4, 16 para N3-N1) para sesiones diarias rápidas.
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
    const bandKey = lesson.stage === 'Fundamentos' ? 'F' : (lesson.stage ?? 'F');
    const maxTasks =
      (practicePolicy.maxTasksPerRoundByBand as Record<string, number>)[bandKey] ??
      practicePolicy.defaultMaxTasksPerRound;
    return enforceDeckPrerequisiteInvariants(
      combinedPractice.slice(0, maxTasks),
      lesson,
      session,
      exposedIds
    );
  }

  // Modo aprendizaje progresivo por micro-oleadas (enseñar 2–3 ítems → practicarlos; ítems grammar respetan teachingWaveSizeGrammar)
  const maxTeachingChunk = Math.max(1, reviewPolicy.maxTeachingChunkSize ?? 5);
  const practicePasses = Math.max(1, reviewPolicy.practicePassesPerBatch ?? 2);
  const activeUnexposedIds = unexposedIds.slice(0, maxTeachingChunk);
  const unexposedItems = activeUnexposedIds
    .map((id) => itemFor(id))
    .filter((it): it is Item => Boolean(it));
  const allUnexposedAreKana =
    unexposedItems.length > 0 &&
    unexposedItems.every((it) => classifyPieceType(it) === 'kana');
  const grammarWaveSize = Math.max(
    1,
    (reviewPolicy as { teachingWaveSizeGrammar?: number }).teachingWaveSizeGrammar ?? 1
  );
  const nonGrammarWaveSize = allUnexposedAreKana
    ? Math.max(2, reviewPolicy.teachingWaveSizeKana ?? 3)
    : Math.max(2, reviewPolicy.teachingWaveSizeWord ?? 2);

  const waves: Item[][] = [];
  let pendingNonGrammar: Item[] = [];
  let pendingGrammar: Item[] = [];
  for (const it of unexposedItems) {
    if (it.kind === 'grammar') {
      if (pendingNonGrammar.length > 0) {
        waves.push(pendingNonGrammar);
        pendingNonGrammar = [];
      }
      pendingGrammar.push(it);
      if (pendingGrammar.length >= grammarWaveSize) {
        waves.push(pendingGrammar);
        pendingGrammar = [];
      }
      continue;
    }
    if (pendingGrammar.length > 0) {
      waves.push(pendingGrammar);
      pendingGrammar = [];
    }
    pendingNonGrammar.push(it);
    if (pendingNonGrammar.length >= nonGrammarWaveSize) {
      waves.push(pendingNonGrammar);
      pendingNonGrammar = [];
    }
  }
  if (pendingGrammar.length > 0) {
    waves.push(pendingGrammar);
  }
  if (pendingNonGrammar.length > 0) {
    waves.push(pendingNonGrammar);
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
      if (single.kind === 'grammar') {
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

  // 3b. Consolidación mixta final: solo ítems ya enseñados en esta tanda o antes (nunca los recortados por maxTeachingChunkSize)
  const activeLessonItemIds = Array.from(new Set([...alreadyExposedIds, ...activeUnexposedIds]));
  const consolidationCards: AdaptiveDeckCard[] = [
    ...deferredPracticeCards,
    ...(practicePasses >= 3
      ? activeLessonItemIds
          .map((id) => itemFor(id))
          .filter((it): it is Item => Boolean(it))
          .map((it) => makePracticeCard(it, 3, waves.length > 1 ? 'Consolidación' : undefined))
      : [])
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

  return enforceDeckPrerequisiteInvariants(deck, lesson, session, exposedIds);
}

interface RawFsrsCardEntry {
  itemId: string;
  modality: FsrsModalityKey;
  card: Card;
  lastRating: DerivedFsrsRating;
  lastAt: string;
  directIndependentReps: number;
  recentLapseTimestamps: readonly string[];
  recentLapseMs: readonly number[];
  leechSuspended: boolean;
}

function advanceRecentLapses(
  existing: RawFsrsCardEntry | undefined,
  eventAtIso: string,
  eventMs: number,
  didLapse: boolean
): { timestamps: readonly string[]; ms: readonly number[] } {
  const prevTimestamps = existing?.recentLapseTimestamps ?? EMPTY_RECENT_LAPSE_TIMESTAMPS;
  const prevMs = existing?.recentLapseMs ?? EMPTY_RECENT_LAPSE_MS;
  if (!didLapse && prevTimestamps.length === 0) {
    return { timestamps: EMPTY_RECENT_LAPSE_TIMESTAMPS, ms: EMPTY_RECENT_LAPSE_MS };
  }
  if (prevMs.length !== prevTimestamps.length) {
    const timestamps = updateRecentLapseTimestamps(prevTimestamps, eventAtIso, eventMs, didLapse);
    return {
      timestamps,
      ms: timestamps.length > 0 ? timestamps.map((ts) => Date.parse(ts)) : EMPTY_RECENT_LAPSE_MS
    };
  }
  const cutoffMs = eventMs - RECENT_LAPSE_WINDOW_MS;
  let allSurvive = true;
  for (let i = 0; i < prevMs.length; i++) {
    const tsMs = prevMs[i]!;
    if (!Number.isFinite(tsMs) || tsMs < cutoffMs || tsMs > eventMs) {
      allSurvive = false;
      break;
    }
  }
  if (allSurvive) {
    if (!didLapse) {
      return { timestamps: prevTimestamps, ms: prevMs };
    }
    return {
      timestamps: [...prevTimestamps, eventAtIso],
      ms: [...prevMs, eventMs]
    };
  }
  const nextTimestamps: string[] = [];
  const nextMs: number[] = [];
  for (let i = 0; i < prevMs.length; i++) {
    const tsMs = prevMs[i]!;
    if (Number.isFinite(tsMs) && tsMs >= cutoffMs && tsMs <= eventMs) {
      nextTimestamps.push(prevTimestamps[i]!);
      nextMs.push(tsMs);
    }
  }
  if (didLapse) {
    nextTimestamps.push(eventAtIso);
    nextMs.push(eventMs);
  }
  if (nextTimestamps.length === 0) {
    return { timestamps: EMPTY_RECENT_LAPSE_TIMESTAMPS, ms: EMPTY_RECENT_LAPSE_MS };
  }
  return { timestamps: nextTimestamps, ms: nextMs };
}

interface ReplayInternals {
  rawCardsByModality: Map<string, RawFsrsCardEntry>;
  cardModKeysByItemId: Map<string, string[]>;
  attemptsByItem: Map<string, StudyAttemptEvent[]>;
  independentHitCountByItem: Map<string, number>;
  independentDistinctDaysByItem: Map<string, Set<string>>;
  touchedLessonsSet: Set<string>;
  presentedSet: Set<string>;
  completedLessonsSet: Set<string>;
}

const replayInternalsByState = new WeakMap<ReplayedStudyState, ReplayInternals>();

function createEmptyReplayInternals(initialCompletedLessons: string[] = []): ReplayInternals {
  return {
    rawCardsByModality: new Map(),
    cardModKeysByItemId: new Map(),
    attemptsByItem: new Map(),
    independentHitCountByItem: new Map(),
    independentDistinctDaysByItem: new Map(),
    touchedLessonsSet: new Set(),
    presentedSet: new Set(),
    completedLessonsSet: new Set(initialCompletedLessons)
  };
}

function cloneReplayInternals(src: ReplayInternals): ReplayInternals {
  const attemptsByItem = new Map<string, StudyAttemptEvent[]>();
  for (const [k, v] of src.attemptsByItem.entries()) {
    attemptsByItem.set(k, v);
  }
  const independentDistinctDaysByItem = new Map<string, Set<string>>();
  for (const [k, v] of src.independentDistinctDaysByItem.entries()) {
    independentDistinctDaysByItem.set(k, v);
  }
  const cardModKeysByItemId = new Map<string, string[]>();
  for (const [k, v] of src.cardModKeysByItemId.entries()) {
    cardModKeysByItemId.set(k, v);
  }
  return {
    rawCardsByModality: new Map(src.rawCardsByModality),
    cardModKeysByItemId,
    attemptsByItem,
    independentHitCountByItem: new Map(src.independentHitCountByItem),
    independentDistinctDaysByItem,
    touchedLessonsSet: new Set(src.touchedLessonsSet),
    presentedSet: new Set(src.presentedSet),
    completedLessonsSet: new Set(src.completedLessonsSet)
  };
}

export function createEmptyReplayedState(initialLessonId?: string): ReplayedStudyState {
  const session = freshSession();
  session.presentations = [];
  if (initialLessonId) {
    session.currentLessonId = initialLessonId;
  }
  const state: ReplayedStudyState = {
    session,
    fsrsCards: {},
    fsrsCardsByItemModality: {},
    fireImplicitCredits: {},
    attemptCountsByItem: {},
    lastExerciseByItem: {},
    exposedItemIds: {},
    lastConfusedByItem: {},
    weakPoints: [],
    validLatenciesByType: {
      kana: [],
      palabra: [],
      kanji: [],
      frase: []
    },
    validLatenciesByExercise: {}
  };
  replayInternalsByState.set(state, createEmptyReplayInternals(session.completedLessonIds));
  return state;
}

function projectRawCardEntry(
  entry: RawFsrsCardEntry,
  dueEffectiveAt?: string
): ReplayedFsrsCardState {
  const dueIso = entry.card.due.toISOString();
  return {
    itemId: entry.itemId,
    stabilityDays: Number(entry.card.stability.toFixed(4)),
    difficulty: Number(entry.card.difficulty.toFixed(4)),
    reps: entry.card.reps,
    lapses: entry.card.lapses,
    lastRating: entry.lastRating,
    lastReviewIso: entry.lastAt,
    dueIso,
    leechSuspended: entry.leechSuspended,
    recentLapseTimestamps:
      entry.recentLapseTimestamps.length > 0 ? [...entry.recentLapseTimestamps] : [],
    dueEffectiveAt: dueEffectiveAt ?? dueIso
  };
}

function projectItemModalitiesWithDispersion(
  itemId: string,
  internals: ReplayInternals,
  fsrsCardsByItemModality: Record<string, ReplayedFsrsCardState>,
  fsrsCards: Record<string, ReplayedFsrsCardState>,
  onlyChangedModKey?: string
): void {
  const modKeys = internals.cardModKeysByItemId.get(itemId);
  if (!modKeys || modKeys.length === 0) return;

  if (modKeys.length === 1) {
    const modKey = modKeys[0]!;
    const entry = internals.rawCardsByModality.get(modKey);
    if (!entry) return;
    const projected = projectRawCardEntry(entry, entry.card.due.toISOString());
    fsrsCardsByItemModality[modKey] = projected;
    fsrsCards[itemId] = projected;
    return;
  }

  const dispersionEntries: SiblingDispersionEntry[] = [];
  for (let i = 0; i < modKeys.length; i++) {
    const modKey = modKeys[i]!;
    const entry = internals.rawCardsByModality.get(modKey);
    if (!entry) continue;
    dispersionEntries.push({
      modKey,
      modality: entry.modality,
      state: entry.card.state,
      dueMs: entry.card.due.getTime(),
      dueIso: entry.card.due.toISOString()
    });
  }
  const effectiveMap = computeSiblingDueEffectiveIsoMap(dispersionEntries);

  let minCard: ReplayedFsrsCardState | undefined;
  for (let i = 0; i < modKeys.length; i++) {
    const modKey = modKeys[i]!;
    const entry = internals.rawCardsByModality.get(modKey);
    if (!entry) continue;
    const nextDueEffective = effectiveMap.get(modKey) ?? entry.card.due.toISOString();
    const existingProjected = fsrsCardsByItemModality[modKey];
    let projected: ReplayedFsrsCardState;
    if (
      onlyChangedModKey &&
      modKey !== onlyChangedModKey &&
      existingProjected &&
      existingProjected.dueEffectiveAt === nextDueEffective
    ) {
      projected = existingProjected;
    } else {
      projected = projectRawCardEntry(entry, nextDueEffective);
      fsrsCardsByItemModality[modKey] = projected;
    }
    if (!minCard || projected.stabilityDays < minCard.stabilityDays) {
      minCard = projected;
    }
  }
  if (minCard) {
    fsrsCards[itemId] = minCard;
  }
}

function isLessonMasteredFromIndex(
  lesson: Lesson,
  internals: ReplayInternals
): boolean {
  const requiredIndep = Math.max(1, Math.ceil(lesson.itemIds.length * 0.8));
  let masteredCount = 0;
  for (let i = 0; i < lesson.itemIds.length; i++) {
    const itemId = lesson.itemIds[i]!;
    const hitCount = internals.independentHitCountByItem.get(itemId) ?? 0;
    if (hitCount < MIN_MASTERY_INDEPENDENT_HITS) continue;
    const days = internals.independentDistinctDaysByItem.get(itemId);
    if (!days || days.size < MIN_MASTERY_DISTINCT_DAYS) continue;
    const modKeys = internals.cardModKeysByItemId.get(itemId);
    if (!modKeys || modKeys.length === 0) continue;
    let minStability = Number.POSITIVE_INFINITY;
    for (let j = 0; j < modKeys.length; j++) {
      const entry = internals.rawCardsByModality.get(modKeys[j]!);
      if (entry && entry.card.stability < minStability) {
        minStability = entry.card.stability;
      }
    }
    if (!Number.isFinite(minStability) || minStability < MIN_MASTERY_STABILITY_DAYS) {
      continue;
    }
    masteredCount++;
    if (masteredCount >= requiredIndep) {
      return true;
    }
  }
  return false;
}

function areLessonPrereqsSatisfied(
  candidate: Lesson,
  completedLessonsSet: Set<string>
): boolean {
  const prereqs = getEffectivePrerequisiteLessonIds(candidate);
  return prereqs.every((id) => completedLessonsSet.has(id));
}

function applyNormalizedStudyEventInPlace(
  internals: ReplayInternals,
  state: ReplayedStudyState,
  ev: StudyLogEvent,
  recoveryMode: boolean,
  options: { projectFsrsImmediately: boolean; syncCompletedLessonsImmediately: boolean }
): boolean {
  const { session } = state;

  if (ev.kind === 'session_lifecycle') {
    if (ev.action === 'reset') {
      return false;
    }
    session.currentLessonId = ev.lessonId;
    if (ev.action === 'complete' || ev.action === 'exit_midway') {
      const targetLesson = lessonFor(ev.lessonId);
      const isMastered = targetLesson
        ? isLessonMasteredFromIndex(targetLesson, internals)
        : false;
      if (isMastered) {
        internals.completedLessonsSet.add(ev.lessonId);
        if (options.syncCompletedLessonsImmediately) {
          session.completedLessonIds = Array.from(internals.completedLessonsSet);
        }
        const currentIdx = LESSON_INDEX_BY_ID.get(ev.lessonId);
        let nextLessonId: string | null = null;
        if (currentIdx !== undefined && currentIdx + 1 < lessons.length) {
          const candidate = lessons[currentIdx + 1]!;
          if (
            !internals.completedLessonsSet.has(candidate.id) &&
            areLessonPrereqsSatisfied(candidate, internals.completedLessonsSet)
          ) {
            nextLessonId = candidate.id;
          }
        }
        if (!nextLessonId) {
          for (let i = 0; i < lessons.length; i++) {
            const candidate = lessons[i]!;
            if (internals.completedLessonsSet.has(candidate.id)) continue;
            if (areLessonPrereqsSatisfied(candidate, internals.completedLessonsSet)) {
              nextLessonId = candidate.id;
              break;
            }
          }
        }
        if (nextLessonId) {
          session.currentLessonId = nextLessonId;
        }
      }
    }
    return false;
  }

  if (ev.kind === 'exposure') {
    // Parte 2: la fase teaching genera un evento 'exposure' sin calificación y sin efecto en FSRS ni en la confianza
    session.currentLessonId = ev.lessonId;
    state.exposedItemIds[ev.itemId] = true;
    const presKey = `${ev.lessonId}:${ev.itemId}`;
    if (!internals.presentedSet.has(presKey)) {
      internals.presentedSet.add(presKey);
      session.presentations.push({
        id: `pres-${ev.id}`,
        lessonId: ev.lessonId,
        stepId: `step-${ev.itemId}`,
        itemId: ev.itemId,
        at: ev.at
      });
    }
    return false;
  }

  // Parte 2: eventos antiguos de copia ('legacy-copy') NO cuentan para el estado de memoria ni para la confianza
  if (isLegacyCopyAttempt(ev)) {
    return false;
  }

  const itemAttemptList = internals.attemptsByItem.get(ev.itemId);
  if (itemAttemptList) {
    itemAttemptList.push(ev);
  } else {
    internals.attemptsByItem.set(ev.itemId, [ev]);
  }

  const exType = ev.exerciseType as ExerciseType | 'HW';
  const isHandwriting = exType === 'HW';
  session.currentLessonId = ev.lessonId;
  state.exposedItemIds[ev.itemId] = true;
  state.attemptCountsByItem[ev.itemId] = (state.attemptCountsByItem[ev.itemId] ?? 0) + 1;
  if (!isHandwriting) {
    state.lastExerciseByItem[ev.itemId] = exType;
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
  const priorForExercise = state.validLatenciesByExercise[bucketKey] ?? [];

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
    state.validLatenciesByExercise[bucketKey] = priorForExercise;
    state.validLatenciesByType[ev.pieceType]?.push(sanitizedLatency.totalValidLatencyMs);
  }

  if (ev.confusedWithItemId) {
    state.lastConfusedByItem[ev.itemId] = ev.confusedWithItemId;
  } else if (ev.correct && !ev.usedReveal && !ev.isSecondAttemptInCard) {
    delete state.lastConfusedByItem[ev.itemId];
  }

  const presKey = `${ev.lessonId}:${ev.itemId}`;
  if (!internals.presentedSet.has(presKey)) {
    internals.presentedSet.add(presKey);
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

  const isIndependentClean = ev.correct && !ev.usedReveal && !ev.isSecondAttemptInCard;
  if (isIndependentClean) {
    internals.independentHitCountByItem.set(
      ev.itemId,
      (internals.independentHitCountByItem.get(ev.itemId) ?? 0) + 1
    );
    if (typeof ev.at === 'string' && ev.at.length >= 10) {
      let days = internals.independentDistinctDaysByItem.get(ev.itemId);
      if (!days) {
        days = new Set<string>();
        internals.independentDistinctDaysByItem.set(ev.itemId, days);
      }
      days.add(ev.at.slice(0, 10));
    }
    const candidateLessons = LESSONS_BY_ITEM_ID.get(ev.itemId);
    if (candidateLessons) {
      if (options.syncCompletedLessonsImmediately) {
        let addedLesson = false;
        for (let i = 0; i < candidateLessons.length; i++) {
          const candLesson = candidateLessons[i]!;
          if (
            !internals.completedLessonsSet.has(candLesson.id) &&
            isLessonMasteredFromIndex(candLesson, internals)
          ) {
            internals.completedLessonsSet.add(candLesson.id);
            addedLesson = true;
          }
        }
        if (addedLesson) {
          session.completedLessonIds = Array.from(internals.completedLessonsSet);
        }
      } else {
        for (let i = 0; i < candidateLessons.length; i++) {
          internals.touchedLessonsSet.add(candidateLessons[i]!.id);
        }
      }
    }
  }

  // Actualizar tarjeta FSRS-6 determinista AISLADA por (itemId, modality) con retención escalonada.
  const reviewDate = new Date(ev.at);
  const reviewMs = reviewDate.getTime();
  const fsrsModality = exerciseTypeToFsrsModality(exType);
  const modKey = modalityCardKey(ev.itemId, fsrsModality);
  const existing = internals.rawCardsByModality.get(modKey);
  const baseCard = existing ? existing.card : createEmptyCard(reviewDate);
  const isRequeuedCleanRetry = ev.correct && !ev.usedReveal && Boolean(ev.isSecondAttemptInCard);
  const mustRecordAgain = !ev.correct || ev.usedReveal;
  if (mustRecordAgain || !isRequeuedCleanRetry || !existing) {
    const rating = toTsFsrsRating(
      mustRecordAgain || isRequeuedCleanRetry ? 'Again' : derivedRating
    );
    const modalityScheduler = getCachedSchedulerForModality(fsrsModality, recoveryMode);
    const outcome = modalityScheduler.next(baseCard, reviewDate, rating);
    const didLapse = outcome.card.lapses > baseCard.lapses;
    const { timestamps: recentLapseTimestamps, ms: recentLapseMs } = advanceRecentLapses(
      existing,
      ev.at,
      reviewMs,
      didLapse
    );
    const leechSuspended =
      outcome.card.lapses > 0
        ? evaluateLeechStatus({
            modality: fsrsModality,
            lapses: outcome.card.lapses,
            difficulty: outcome.card.difficulty,
            recentLapsesInWindow: recentLapseTimestamps.length
          })
        : false;
    const nextEntry: RawFsrsCardEntry = {
      itemId: ev.itemId,
      modality: fsrsModality,
      card: outcome.card,
      lastRating: mustRecordAgain || isRequeuedCleanRetry ? 'Again' : derivedRating,
      lastAt: ev.at,
      directIndependentReps:
        (existing?.directIndependentReps ?? 0) + (isIndependentClean ? 1 : 0),
      recentLapseTimestamps,
      recentLapseMs,
      leechSuspended
    };
    internals.rawCardsByModality.set(modKey, nextEntry);
    const itemModKeys = internals.cardModKeysByItemId.get(ev.itemId);
    if (!itemModKeys) {
      internals.cardModKeysByItemId.set(ev.itemId, [modKey]);
    } else if (!itemModKeys.includes(modKey)) {
      itemModKeys.push(modKey);
    }
    if (options.projectFsrsImmediately) {
      projectItemModalitiesWithDispersion(
        ev.itemId,
        internals,
        state.fsrsCardsByItemModality,
        state.fsrsCards,
        modKey
      );
    }
  }

  // Crédito implícito FIRe (estrictamente aislado a 'reading', nunca cruza hacia 'listening'/'production')
  const fireEdges = getLoadedFireEdges();
  const fireMod = fsrsModalityToFireModality(fsrsModality);
  if (
    isIndependentClean &&
    fireMod === 'reading' &&
    fireEdges.length > 0 &&
    (!fireEdgesReadingFromIds || fireEdgesReadingFromIds.has(ev.itemId))
  ) {
    const ancestorStates: Record<string, { directIndependentReps: number; retrievability: number }> = {};
    for (const entry of internals.rawCardsByModality.values()) {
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
      state.fireImplicitCredits[toId] = Number(
        Math.min(1, (state.fireImplicitCredits[toId] ?? 0) + credit).toFixed(4)
      );
    }
  }

  return true;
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
  const activeEvents = sliceEventsAfterLastReset(sorted);
  const state = createEmptyReplayedState(initialLessonId);
  const internals = replayInternalsByState.get(state)!;
  const recoveryMode = getFsrsRecoveryMode();

  for (let i = 0; i < activeEvents.length; i++) {
    const ev = normalizeStoredStudyEvent(activeEvents[i]!, defaultProfileId);
    applyNormalizedStudyEventInPlace(internals, state, ev, recoveryMode, {
      projectFsrsImmediately: false,
      syncCompletedLessonsImmediately: false
    });
  }

  for (const lessonId of internals.touchedLessonsSet) {
    if (internals.completedLessonsSet.has(lessonId)) continue;
    const lesson = lessonFor(lessonId);
    if (lesson && isLessonMasteredFromIndex(lesson, internals)) {
      internals.completedLessonsSet.add(lessonId);
    }
  }
  state.session.completedLessonIds = Array.from(internals.completedLessonsSet);

  for (const itemId of internals.cardModKeysByItemId.keys()) {
    projectItemModalitiesWithDispersion(
      itemId,
      internals,
      state.fsrsCardsByItemModality,
      state.fsrsCards
    );
  }

  state.weakPoints = computeWeakPointsFromAttempts(internals.attemptsByItem);
  return state;
}

/**
 * Aplica de forma incremental un único evento `StudyLogEvent` sobre un estado previamente proyectado,
 * devolviendo un nuevo `ReplayedStudyState` con paridad exacta respecto a `replayStudyEventsToState`.
 * En eventos `exposure` o `legacy-copy`, conserva las mismas referencias de `session.attempts`,
 * `fsrsCards`, `fsrsCardsByItemModality` y `weakPoints` para evitar recomputaciones en la UI.
 */
export function applyStudyEventToState(
  currentState: ReplayedStudyState,
  rawEvent: StudyLogEvent
): ReplayedStudyState {
  const ev = normalizeStoredStudyEvent(rawEvent, resolveDefaultProfileId());

  if (ev.kind === 'attempt' && isLegacyCopyAttempt(ev)) {
    return currentState;
  }

  const prevInternals =
    replayInternalsByState.get(currentState) ??
    createEmptyReplayInternals(currentState.session.completedLessonIds);

  const nextInternals = cloneReplayInternals(prevInternals);
  const recoveryMode = getFsrsRecoveryMode();

  if (ev.kind === 'exposure') {
    const presKey = `${ev.lessonId}:${ev.itemId}`;
    const needsNewPresentation = !nextInternals.presentedSet.has(presKey);
    const nextPresentations = needsNewPresentation
      ? [...currentState.session.presentations]
      : currentState.session.presentations;
    const nextExposed = currentState.exposedItemIds[ev.itemId]
      ? currentState.exposedItemIds
      : { ...currentState.exposedItemIds };
    const nextState: ReplayedStudyState = {
      ...currentState,
      session: {
        ...currentState.session,
        presentations: nextPresentations
      },
      exposedItemIds: nextExposed
    };
    applyNormalizedStudyEventInPlace(nextInternals, nextState, ev, recoveryMode, {
      projectFsrsImmediately: true,
      syncCompletedLessonsImmediately: true
    });
    replayInternalsByState.set(nextState, nextInternals);
    return nextState;
  }

  if (ev.kind === 'session_lifecycle') {
    if (ev.action === 'reset') {
      return createEmptyReplayedState();
    }
    const prevCompletedSize = nextInternals.completedLessonsSet.size;
    const nextState: ReplayedStudyState = {
      ...currentState,
      session: {
        ...currentState.session
      }
    };
    applyNormalizedStudyEventInPlace(nextInternals, nextState, ev, recoveryMode, {
      projectFsrsImmediately: true,
      syncCompletedLessonsImmediately: true
    });
    if (nextInternals.completedLessonsSet.size === prevCompletedSize) {
      nextState.session.completedLessonIds = currentState.session.completedLessonIds;
    }
    replayInternalsByState.set(nextState, nextInternals);
    return nextState;
  }

  // Evento `attempt` válido (no legacy-copy): copy-on-write de las ramas modificadas
  const prevItemAttempts = nextInternals.attemptsByItem.get(ev.itemId);
  if (prevItemAttempts) {
    nextInternals.attemptsByItem.set(ev.itemId, [...prevItemAttempts]);
  }
  const prevIndepDays = nextInternals.independentDistinctDaysByItem.get(ev.itemId);
  if (prevIndepDays) {
    nextInternals.independentDistinctDaysByItem.set(ev.itemId, new Set(prevIndepDays));
  }
  const prevModKeys = nextInternals.cardModKeysByItemId.get(ev.itemId);
  if (prevModKeys) {
    nextInternals.cardModKeysByItemId.set(ev.itemId, [...prevModKeys]);
  }

  const presKey = `${ev.lessonId}:${ev.itemId}`;
  const needsNewPresentation = !nextInternals.presentedSet.has(presKey);
  const nextValidLatenciesByExercise = { ...currentState.validLatenciesByExercise };
  const exType = ev.exerciseType as ExerciseType | 'HW';
  const bucketKey = exType === 'HW' ? `${ev.pieceType}:HW` : latencyBucketKey(ev.pieceType, exType);
  if (nextValidLatenciesByExercise[bucketKey]) {
    nextValidLatenciesByExercise[bucketKey] = [...nextValidLatenciesByExercise[bucketKey]!];
  }
  const nextValidLatenciesByType: Record<StudyPieceType, number[]> = {
    ...currentState.validLatenciesByType,
    [ev.pieceType]: [...(currentState.validLatenciesByType[ev.pieceType] ?? [])]
  };

  const nextState: ReplayedStudyState = {
    ...currentState,
    session: {
      ...currentState.session,
      presentations: needsNewPresentation
        ? [...currentState.session.presentations]
        : currentState.session.presentations,
      attempts: [...currentState.session.attempts]
    },
    fsrsCards: { ...currentState.fsrsCards },
    fsrsCardsByItemModality: { ...currentState.fsrsCardsByItemModality },
    fireImplicitCredits: { ...currentState.fireImplicitCredits },
    attemptCountsByItem: { ...currentState.attemptCountsByItem },
    lastExerciseByItem: { ...currentState.lastExerciseByItem },
    exposedItemIds: currentState.exposedItemIds[ev.itemId]
      ? currentState.exposedItemIds
      : { ...currentState.exposedItemIds },
    lastConfusedByItem: { ...currentState.lastConfusedByItem },
    validLatenciesByType: nextValidLatenciesByType,
    validLatenciesByExercise: nextValidLatenciesByExercise
  };

  applyNormalizedStudyEventInPlace(nextInternals, nextState, ev, recoveryMode, {
    projectFsrsImmediately: true,
    syncCompletedLessonsImmediately: true
  });

  nextState.weakPoints = computeWeakPointsFromAttempts(nextInternals.attemptsByItem);
  replayInternalsByState.set(nextState, nextInternals);
  return nextState;
}

// ============================================================================
// ALMACENAMIENTO APPEND-ONLY EN INDEXEDDB + COLA DE VACIADO EN VISIBILITYCHANGE/PAGEHIDE
// ============================================================================
const IDB_DATABASE_VERSION = 3;
const FLUSH_DEBOUNCE_MS = 150;
const memoryEventsFallback: Map<string, StudyLogEvent> = new Map();
const pendingFlushQueue: StudyLogEvent[] = [];
const dbOpenPromiseCache = new Map<
  string,
  { factory: IDBFactory; promise: Promise<IDBDatabase> }
>();
let activeFlushPromise: Promise<void> | null = null;
let pendingFlushTimer: ReturnType<typeof setTimeout> | null = null;
let lifecycleListenersRegistered = false;

function cancelScheduledFlush(): void {
  if (pendingFlushTimer !== null) {
    clearTimeout(pendingFlushTimer);
    pendingFlushTimer = null;
  }
}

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
  version: number = IDB_DATABASE_VERSION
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
      const store = db.objectStoreNames.contains(IDB_STORE_NAME)
        ? req.transaction!.objectStore(IDB_STORE_NAME)
        : db.createObjectStore(IDB_STORE_NAME, { keyPath: 'id' });
      if (!store.indexNames.contains('by_at')) {
        store.createIndex('by_at', 'at', { unique: false });
      }
      if (!store.indexNames.contains('by_profileId')) {
        store.createIndex('by_profileId', 'profileId', { unique: false });
      }
      // Migración v3: asignar profileId: 'default' a registros legacy sin profileId o vacío
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        const record = cursor.value as Partial<StudyLogEvent> | undefined;
        if (
          record &&
          (!record.profileId ||
            (typeof record.profileId === 'string' && record.profileId.trim() === ''))
        ) {
          cursor.update({ ...record, profileId: 'default' });
        }
        cursor.continue();
      };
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
        } catch (_err) {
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
  const key = dbCacheKey(IDB_DATABASE_NAME, IDB_DATABASE_VERSION);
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
  cancelScheduledFlush();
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

  const shouldFlushImmediately =
    typeof window === 'undefined' ||
    (event.kind === 'session_lifecycle' &&
      (event.action === 'complete' || event.action === 'exit_midway'));

  if (shouldFlushImmediately) {
    await flushPendingStudyEvents();
  } else if (pendingFlushTimer === null) {
    pendingFlushTimer = setTimeout(() => {
      pendingFlushTimer = null;
      void flushPendingStudyEvents().catch(() => {});
    }, FLUSH_DEBOUNCE_MS);
  }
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

  if (pendingFlushQueue.length > 0) {
    await flushPendingStudyEvents().catch(() => {});
  }

  try {
    const rows = await withEventsDb(
      (db) =>
        new Promise<StudyLogEvent[]>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE_NAME, 'readonly');
          const store = tx.objectStore(IDB_STORE_NAME);
          const useProfileIndex =
            Boolean(profileId) &&
            store.indexNames.contains('by_profileId') &&
            typeof IDBKeyRange !== 'undefined';

          if (!useProfileIndex || !profileId) {
            const req = store.getAll();
            req.onsuccess = () => resolve((req.result as StudyLogEvent[]) ?? []);
            req.onerror = () =>
              reject(req.error ?? new Error('No se pudieron leer los eventos de IndexedDB'));
            return;
          }

          const index = store.index('by_profileId');
          const keysToQuery = new Set<string>([profileId]);
          if (profileId === defaultId || profileId === 'perfil-principal') {
            keysToQuery.add('default');
            keysToQuery.add('perfil-principal');
          }

          const collected = new Map<string, StudyLogEvent>();
          let remaining = keysToQuery.size;
          let failed = false;

          for (const key of keysToQuery) {
            const req = index.getAll(IDBKeyRange.only(key));
            req.onsuccess = () => {
              if (failed) return;
              const list = (req.result as StudyLogEvent[]) ?? [];
              for (const row of list) {
                collected.set(row.id, row);
              }
              remaining -= 1;
              if (remaining === 0) {
                resolve(Array.from(collected.values()));
              }
            };
            req.onerror = () => {
              if (failed) return;
              failed = true;
              reject(req.error ?? new Error('No se pudieron leer los eventos por perfil en IndexedDB'));
            };
          }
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

export function createProfileResetEvent(
  profileId: string = resolveDefaultProfileId(),
  now: string = new Date().toISOString()
): StudySessionLifecycleEvent {
  return {
    id: `evt-reset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: 'session_lifecycle',
    schemaVersion: STUDY_LOG_SCHEMA_VERSION,
    profileId,
    lessonId: lessons[0]?.id ?? 'lesson-f01-vocales',
    action: 'reset',
    cardsCompleted: 0,
    totalCardsPlanned: 0,
    at: now
  };
}

export async function clearAllStudyEvents(profileId?: string): Promise<StudyLogEvent[]> {
  cancelScheduledFlush();
  const defaultId = resolveDefaultProfileId();
  if (!profileId) {
    pendingFlushQueue.length = 0;
    memoryEventsFallback.clear();
  } else {
    for (let i = pendingFlushQueue.length - 1; i >= 0; i--) {
      if (matchesProfileFilter(pendingFlushQueue[i]!, profileId, defaultId)) {
        pendingFlushQueue.splice(i, 1);
      }
    }
    for (const [id, ev] of memoryEventsFallback.entries()) {
      if (matchesProfileFilter(ev, profileId, defaultId)) {
        memoryEventsFallback.delete(id);
      }
    }
  }
  if (activeFlushPromise) {
    await activeFlushPromise.catch(() => {});
  }
  if (!profileId) {
    pendingFlushQueue.length = 0;
    memoryEventsFallback.clear();
  } else {
    for (let i = pendingFlushQueue.length - 1; i >= 0; i--) {
      if (matchesProfileFilter(pendingFlushQueue[i]!, profileId, defaultId)) {
        pendingFlushQueue.splice(i, 1);
      }
    }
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

/**
 * Reinicia atómicamente el progreso de un perfil:
 * 1. Drena cualquier flush en vuelo y borra eventos locales en IndexedDB/memoria.
 * 2. Opcionalmente registra un tombstone append-only (`action: 'reset'`) para que cualquier
 *    sincronización futura con el backend inmutable D1 ignore todos los eventos anteriores.
 */
export async function resetProfileProgress(
  profileId: string = resolveDefaultProfileId(),
  options?: { recordTombstone?: boolean; now?: string }
): Promise<StudyLogEvent[]> {
  let maxAtMs = 0;
  try {
    const existing = await loadAllStudyEvents(profileId);
    for (const ev of existing) {
      const ms = Date.parse(ev.at);
      if (Number.isFinite(ms) && ms > maxAtMs) {
        maxAtMs = ms;
      }
    }
  } catch (_err) {
    // Best-effort: si no se pudo leer el máximo previo, se usará Date.now().
  }
  await clearAllStudyEvents(profileId);
  if (options?.recordTombstone === false) {
    return [];
  }
  const safeNow =
    options?.now ?? new Date(Math.max(Date.now(), maxAtMs + 1000)).toISOString();
  const resetEvent = createProfileResetEvent(profileId, safeNow);
  await appendStudyEvent(resetEvent);
  await flushPendingStudyEvents();
  return [resetEvent];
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
