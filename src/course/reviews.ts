import { createEmptyCard, Rating, type Card as FsrsCard, type Grade } from 'ts-fsrs';
import {
  computeSiblingDueEffectiveIsoMap,
  evaluateLeechStatus,
  getModalityPriorityRank,
  getSchedulerForModality,
  MEMORY_POLICY,
  updateRecentLapseTimestamps,
  type FsrsModalityKey,
  type SiblingDispersionEntry
} from './fsrs-scheduler';
import reviewPolicy from './review-policy.json';
import {
  items,
  objectives,
  itemFor,
  objectiveFor,
  type Item,
  type Modality,
  type Objective,
  type Task
} from './catalog';
import { independent, type Attempt, type Session } from './session';

export type ReviewStatus = 'overdue' | 'due_soon' | 'stable' | 'unscheduled';

export interface ItemReviewState {
  item: Item;
  objectiveId: string;
  modality: Modality;
  fsrsModality?: FsrsModalityKey;
  status: ReviewStatus;
  dueAt: string | null;
  dueEffectiveAt?: string | null;
  lastReviewedAt: string | null;
  stabilityDays: number;
  difficulty: number;
  reps: number;
  lapses: number;
  leechSuspended?: boolean;
  independentCount: number;
  assistedCount: number;
  recommendedTask: Task;
}

export interface SuspendedLeechCard {
  key: string;
  itemId: string;
  modality: FsrsModalityKey;
  card: PrecomputedFsrsCard;
}

export interface ObjectiveReviewGroup {
  objective: Objective;
  status: ReviewStatus;
  dueCount: number;
  stableCount: number;
  items: ItemReviewState[];
}

export interface ReviewQueueSummary {
  dueNow: ItemReviewState[];
  dueSoon: ItemReviewState[];
  stable: ItemReviewState[];
  groups: ObjectiveReviewGroup[];
  nextRecommendedReview?: ItemReviewState;
}

export type ReviewLoadPreset = 'ligera' | 'estandar' | 'intensiva' | 'sin_limite';
export const REVIEW_LOAD_STORAGE_KEY = 'shirube.review-load.v1';
const FSRS_RECOVERY_KEY = 'shirube:fsrs-recovery-mode';

function readStorageSafe(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    return null;
  }
  return null;
}

export function getReviewLoadPreference(): ReviewLoadPreset {
  const raw = readStorageSafe(REVIEW_LOAD_STORAGE_KEY);
  if (raw === 'ligera' || raw === 'estandar' || raw === 'intensiva' || raw === 'sin_limite') {
    return raw;
  }
  const def = (reviewPolicy as { defaultReviewLoad?: ReviewLoadPreset }).defaultReviewLoad;
  return def ?? 'estandar';
}

export function setReviewLoadPreference(load: ReviewLoadPreset): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(REVIEW_LOAD_STORAGE_KEY, load);
    } else if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REVIEW_LOAD_STORAGE_KEY, load);
    }
  } catch (_err) {
    // Ignorar errores de almacenamiento restringido
  }
}

export function resolveDailyReviewQuota(load: ReviewLoadPreset = getReviewLoadPreference()): number {
  const map = (reviewPolicy as { dailyReviewQuotaByLoad?: Record<string, number> })
    .dailyReviewQuotaByLoad;
  return map?.[load] ?? reviewPolicy.maxDailyRecommendedReviews ?? 30;
}

function readActiveRecoveryMode(explicit?: boolean): boolean {
  if (typeof explicit === 'boolean') return explicit;
  return readStorageSafe(FSRS_RECOVERY_KEY) === 'true';
}

function buildReviewTask(item: Item, objective: Objective): Task {
  const isMeaningTask = Boolean(item.meaning) && objective.modality === 'reading';
  if (isMeaningTask) {
    return {
      id: `rev-${objective.id}-${item.id}-meaning`,
      lessonId: objective.lessonId,
      itemId: item.id,
      objectiveId: objective.id,
      kind: 'meaning',
      modality: 'reading',
      prompt: `Repaso: ¿qué significa «${item.jp}» en español?`,
      contextJp: item.contextSentence,
      contextEs: item.contextTranslation
    };
  }

  if (objective.modality === 'listening' && item.audioAssetId) {
    return {
      id: `rev-${objective.id}-${item.id}-audio`,
      lessonId: objective.lessonId,
      itemId: item.id,
      objectiveId: objective.id,
      kind: 'audio',
      modality: 'listening',
      prompt: `Repaso auditivo: escucha la mora y escríbela en hiragana`
    };
  }

  if (item.meaning) {
    return {
      id: `rev-${objective.id}-${item.id}-kana`,
      lessonId: objective.lessonId,
      itemId: item.id,
      objectiveId: objective.id,
      kind: 'kana',
      modality: 'production',
      prompt: `Repaso escrito: escribe «${item.meaning}» en japonés (hiragana)`,
      contextJp: item.contextSentence,
      contextEs: item.contextTranslation
    };
  }

  return {
    id: `rev-${objective.id}-${item.id}-kana`,
    lessonId: objective.lessonId,
    itemId: item.id,
    objectiveId: objective.id,
    kind: 'kana',
    modality: 'keyboard',
    prompt: `Repaso: escribe en hiragana la mora «${item.romaji}»`
  };
}

function attemptFsrsModality(att: Attempt): FsrsModalityKey {
  if (att.exerciseType === 'P1') return 'production';
  if (att.exerciseType === 'P2') return 'listening';
  if (att.exerciseType === 'P3') return 'kanji-reading';
  if (att.exerciseType === 'P4') return 'kana-reading';
  if (att.exerciseType === 'P5') return 'grammar-cloze';
  if (att.exerciseType === 'P6') return 'reading-meaning';
  if (att.exerciseType === 'HW') return 'handwriting';
  if (att.modality === 'handwriting') return 'handwriting';
  if (att.modality === 'listening') return 'listening';
  if (att.modality === 'reading') return 'reading-meaning';
  return 'production';
}

function objectiveModalityToCardKeys(itemId: string, modality: Modality): Array<{ key: string; fsrsModality: FsrsModalityKey }> {
  if (modality === 'listening') return [{ key: `${itemId}::listening`, fsrsModality: 'listening' }];
  if (modality === 'handwriting') return [{ key: `${itemId}::handwriting`, fsrsModality: 'handwriting' }];
  if (modality === 'speaking') return [];
  if (modality === 'production' || modality === 'keyboard') {
    return [
      { key: `${itemId}::production`, fsrsModality: 'production' },
      { key: `${itemId}::grammar-cloze`, fsrsModality: 'grammar-cloze' }
    ];
  }
  return [
    { key: `${itemId}::reading-meaning`, fsrsModality: 'reading-meaning' },
    { key: `${itemId}::kanji-reading`, fsrsModality: 'kanji-reading' },
    { key: `${itemId}::kana-reading`, fsrsModality: 'kana-reading' }
  ];
}

function attemptMatchesObjectiveModality(att: Attempt, objectiveModality: Modality): boolean {
  const fsrsMod = attemptFsrsModality(att);
  if (objectiveModality === 'listening') return fsrsMod === 'listening';
  if (objectiveModality === 'handwriting') return fsrsMod === 'handwriting';
  if (objectiveModality === 'speaking') return false;
  if (objectiveModality === 'production' || objectiveModality === 'keyboard') {
    return fsrsMod === 'production' || fsrsMod === 'grammar-cloze';
  }
  return (
    fsrsMod === 'reading-meaning' ||
    fsrsMod === 'kanji-reading' ||
    fsrsMod === 'kana-reading'
  );
}

/**
 * Proyecta tarjetas FSRS-6 aisladas por (itemId, modality) a partir de `session.attempts`
 * usando la misma política que `replayStudyEventsToState`:
 * - Retención escalonada por modalidad (respetando recoveryMode <= retención de modalidad).
 * - `!correct` o `usedReveal` (`assisted && !correction`) SIEMPRE actualizan la tarjeta con `Rating.Again`.
 * - Reintentos limpios reencolados (`correct && correction`) no avanzan estabilidad positiva.
 * - Metadatos de leech y dispersión determinista `dueEffectiveAt` entre hermanos.
 */
export function projectCardsByModalityFromSession(
  session: Session,
  recoveryMode: boolean = readActiveRecoveryMode()
): Record<string, PrecomputedFsrsCard> {
  const sorted = [...session.attempts].sort(
    (a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id)
  );
  const raw = new Map<
    string,
    {
      itemId: string;
      modality: FsrsModalityKey;
      card: FsrsCard;
      lastRating: string;
      lastAt: string;
      recentLapseTimestamps: readonly string[];
      leechSuspended: boolean;
    }
  >();
  const keysByItem = new Map<string, string[]>();

  for (const att of sorted) {
    const attemptDate = new Date(att.at);
    const attemptMs = attemptDate.getTime();
    const mod = attemptFsrsModality(att);
    const key = `${att.itemId}::${mod}`;
    const existing = raw.get(key);
    const baseCard = existing ? existing.card : createEmptyCard(attemptDate);

    const isRequeuedCleanRetry = att.correct && att.correction;
    const isRevealOrFailure = !att.correct || (att.assisted && !att.correction);

    if (isRevealOrFailure || !isRequeuedCleanRetry || !existing) {
      let rating: Grade = Rating.Again;
      let lastRating = 'Again';
      if (!isRevealOrFailure && !isRequeuedCleanRetry && independent(att)) {
        if (att.rating === 'Easy') {
          rating = Rating.Easy;
          lastRating = 'Easy';
        } else {
          rating = Rating.Good;
          lastRating = 'Good';
        }
      }
      const scheduler = getSchedulerForModality(mod, { recoveryMode });
      const outcome = scheduler.next(baseCard, attemptDate, rating);
      const didLapse = outcome.card.lapses > baseCard.lapses;
      const recentLapseTimestamps = updateRecentLapseTimestamps(
        existing?.recentLapseTimestamps,
        att.at,
        attemptMs,
        didLapse
      );
      const leechSuspended = evaluateLeechStatus({
        modality: mod,
        lapses: outcome.card.lapses,
        difficulty: outcome.card.difficulty,
        recentLapsesInWindow: recentLapseTimestamps.length
      });
      raw.set(key, {
        itemId: att.itemId,
        modality: mod,
        card: outcome.card,
        lastRating,
        lastAt: att.at,
        recentLapseTimestamps,
        leechSuspended
      });
      const itemKeys = keysByItem.get(att.itemId);
      if (!itemKeys) {
        keysByItem.set(att.itemId, [key]);
      } else if (!itemKeys.includes(key)) {
        itemKeys.push(key);
      }
    }
  }

  const out: Record<string, PrecomputedFsrsCard> = {};
  for (const [, itemKeys] of keysByItem.entries()) {
    const entries: SiblingDispersionEntry[] = [];
    for (let i = 0; i < itemKeys.length; i++) {
      const modKey = itemKeys[i]!;
      const entry = raw.get(modKey)!;
      entries.push({
        modKey,
        modality: entry.modality,
        state: entry.card.state,
        dueMs: entry.card.due.getTime(),
        dueIso: entry.card.due.toISOString()
      });
    }
    const effectiveMap = computeSiblingDueEffectiveIsoMap(entries);
    for (let i = 0; i < itemKeys.length; i++) {
      const modKey = itemKeys[i]!;
      const entry = raw.get(modKey)!;
      const dueIso = entry.card.due.toISOString();
      out[modKey] = {
        itemId: entry.itemId,
        stabilityDays: Number(entry.card.stability.toFixed(4)),
        difficulty: Number(entry.card.difficulty.toFixed(4)),
        reps: entry.card.reps,
        lapses: entry.card.lapses,
        lastRating: entry.lastRating,
        lastReviewIso: entry.lastAt,
        dueIso,
        dueEffectiveAt: effectiveMap.get(modKey) ?? dueIso,
        leechSuspended: entry.leechSuspended,
        recentLapseTimestamps: [...entry.recentLapseTimestamps]
      };
    }
  }
  return out;
}

interface TimedCacheEntry<T> {
  bucketKey: string;
  value: T;
}

const reviewQueueCache = new WeakMap<Session, TimedCacheEntry<ReviewQueueSummary>>();
const itemReviewCache = new WeakMap<Session, TimedCacheEntry<Map<string, ItemReviewState | null>>>();

function makeReviewCacheBucket(now: Date, recoveryMode: boolean, load: ReviewLoadPreset): string {
  return `${Math.floor(now.getTime() / 60_000)}:${recoveryMode ? 'rec' : 'std'}:${load}`;
}

export interface PrecomputedFsrsCard {
  itemId: string;
  stabilityDays: number;
  difficulty: number;
  reps: number;
  lapses: number;
  lastRating: string;
  lastReviewIso: string;
  dueIso: string;
  leechSuspended?: boolean;
  recentLapseTimestamps?: string[];
  dueEffectiveAt?: string;
}

/**
 * Selector dedicado para la clínica de leeches: expone exclusivamente las tarjetas
 * `${itemId}::${modality}` suspendidas por `leechSuspended === true`.
 */
export function getSuspendedLeechCards(
  fsrsCardsByItemModality: Record<string, PrecomputedFsrsCard>
): SuspendedLeechCard[] {
  const suspended: SuspendedLeechCard[] = [];
  for (const [key, card] of Object.entries(fsrsCardsByItemModality)) {
    if (card.leechSuspended !== true) continue;
    const sepIdx = key.lastIndexOf('::');
    const itemId = sepIdx >= 0 ? key.slice(0, sepIdx) : card.itemId;
    const modality = (sepIdx >= 0 ? key.slice(sepIdx + 2) : 'production') as FsrsModalityKey;
    suspended.push({ key, itemId, modality, card });
  }
  suspended.sort(
    (a, b) =>
      b.card.lapses - a.card.lapses ||
      a.itemId.localeCompare(b.itemId) ||
      a.modality.localeCompare(b.modality)
  );
  return suspended;
}

function selectPrecomputedCard(
  cardsByModality: Record<string, PrecomputedFsrsCard>,
  itemId: string,
  modality: Modality
): { card: PrecomputedFsrsCard; fsrsModality: FsrsModalityKey } | { suspendedOnly: true } | undefined {
  const mapped = objectiveModalityToCardKeys(itemId, modality);
  const existing: Array<{ card: PrecomputedFsrsCard; fsrsModality: FsrsModalityKey }> = [];
  for (let i = 0; i < mapped.length; i++) {
    const entry = mapped[i]!;
    const card = cardsByModality[entry.key];
    if (card) {
      existing.push({ card, fsrsModality: entry.fsrsModality });
    }
  }
  if (existing.length === 0) return undefined;

  const active = existing.filter((e) => e.card.leechSuspended !== true);
  if (active.length === 0) {
    return { suspendedOnly: true };
  }
  return active.sort((a, b) => a.card.stabilityDays - b.card.stabilityDays)[0];
}

/**
 * Construye la cola de repasos consumiendo directamente las tarjetas FSRS precomputadas
 * por (itemId, modality) — sin re-ejecutar replayAttemptsWithFsrs (fuente única de verdad).
 * - Excluye tarjetas con `leechSuspended === true` de la cola regular.
 * - Evalúa vencimientos con `dueEffectiveAt ?? dueIso`.
 * - Aplica burying diario reactivo en `dueNow` (máx. 1 modalidad por `itemId` al día,
 *   priorizando modalidades productivas sobre receptivas).
 */
export function buildReviewQueueFromCards(
  session: Session,
  fsrsCardsByItemModality: Record<string, PrecomputedFsrsCard>,
  now?: Date,
  options?: { reviewLoad?: ReviewLoadPreset }
): ReviewQueueSummary {
  const effectiveNow = now ?? new Date();
  const reviewLoad = options?.reviewLoad ?? getReviewLoadPreference();
  const nowTime = effectiveNow.getTime();
  const buryWindowMs = Math.max(0, MEMORY_POLICY.siblingBuryWindowHours ?? 20) * 3_600_000;
  const allStates: ItemReviewState[] = [];
  const seenKeys = new Set<string>();

  const attemptsByItem = new Map<string, Attempt[]>();
  for (const att of session.attempts) {
    const list = attemptsByItem.get(att.itemId);
    if (list) list.push(att);
    else attemptsByItem.set(att.itemId, [att]);
  }

  for (const objective of objectives) {
    for (const itemId of objective.itemIds) {
      const dedupeKey = `${itemId}::${objective.modality}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const item = itemFor(itemId);
      if (!item) continue;

      const selected = selectPrecomputedCard(fsrsCardsByItemModality, itemId, objective.modality);
      if (selected && 'suspendedOnly' in selected) {
        // Excluida de la cola regular por leechSuspended === true (disponible en getSuspendedLeechCards)
        continue;
      }

      const itemAttempts = attemptsByItem.get(itemId) ?? [];

      if (!selected) {
        allStates.push({
          item,
          objectiveId: objective.id,
          modality: objective.modality,
          status: 'unscheduled',
          dueAt: null,
          dueEffectiveAt: null,
          lastReviewedAt: null,
          stabilityDays: 0,
          difficulty: 0,
          reps: 0,
          lapses: 0,
          leechSuspended: false,
          independentCount: 0,
          assistedCount: 0,
          recommendedTask: buildReviewTask(item, objective)
        });
        continue;
      }

      const { card: pre, fsrsModality } = selected;
      const effectiveDueIso = pre.dueEffectiveAt ?? pre.dueIso;
      const dueTime = Date.parse(effectiveDueIso);
      const hoursUntilDue = (dueTime - nowTime) / (1000 * 60 * 60);
      const modalityAttempts = itemAttempts.filter((a) =>
        attemptMatchesObjectiveModality(a, objective.modality)
      );
      const independentCount = modalityAttempts.filter(independent).length;
      const assistedCount = modalityAttempts.filter(
        (a) => a.correct && (a.assisted || a.correction)
      ).length;

      let status: ReviewStatus = 'stable';
      if (pre.lastRating === 'Again' || independentCount === 0 || dueTime <= nowTime) {
        status = 'overdue';
      } else if (hoursUntilDue <= reviewPolicy.urgentWindowHours) {
        status = 'due_soon';
      }

      allStates.push({
        item,
        objectiveId: objective.id,
        modality: objective.modality,
        fsrsModality,
        status,
        dueAt: effectiveDueIso,
        dueEffectiveAt: effectiveDueIso,
        lastReviewedAt: pre.lastReviewIso,
        stabilityDays: Number(pre.stabilityDays.toFixed(1)),
        difficulty: Number(pre.difficulty.toFixed(1)),
        reps: pre.reps,
        lapses: pre.lapses,
        leechSuspended: false,
        independentCount,
        assistedCount,
        recommendedTask: buildReviewTask(item, objective)
      });
    }
  }

  // Burying reactivo en dueNow: máx. 1 modalidad por itemId dentro de la ventana diaria,
  // priorizando modalidades productivas (handwriting/production) sobre receptivas.
  const rawOverdue = allStates
    .filter((s) => s.status === 'overdue')
    .sort((a, b) => {
      const prioDiff =
        getModalityPriorityRank(a.fsrsModality ?? a.modality) -
        getModalityPriorityRank(b.fsrsModality ?? b.modality);
      if (prioDiff !== 0) return prioDiff;
      return (a.dueAt ?? '').localeCompare(b.dueAt ?? '');
    });

  const acceptedDueByItem = new Map<string, number[]>();
  const dedupedOverdue: ItemReviewState[] = [];
  for (const state of rawOverdue) {
    const dueMs = state.dueAt ? Date.parse(state.dueAt) : nowTime;
    const effectiveMs = Number.isFinite(dueMs) ? dueMs : nowTime;
    const existingMs = acceptedDueByItem.get(state.item.id);
    if (
      existingMs &&
      existingMs.some((otherMs) => Math.abs(effectiveMs - otherMs) < buryWindowMs || (effectiveMs <= nowTime && otherMs <= nowTime))
    ) {
      continue;
    }
    if (existingMs) {
      existingMs.push(effectiveMs);
    } else {
      acceptedDueByItem.set(state.item.id, [effectiveMs]);
    }
    dedupedOverdue.push(state);
  }

  const dailyQuota = resolveDailyReviewQuota(reviewLoad);
  const dueNow = dedupedOverdue
    .sort(
      (a, b) =>
        (a.dueAt ?? '').localeCompare(b.dueAt ?? '') ||
        getModalityPriorityRank(a.fsrsModality ?? a.modality) -
          getModalityPriorityRank(b.fsrsModality ?? b.modality) ||
        a.item.id.localeCompare(b.item.id)
    )
    .slice(0, dailyQuota);

  const dueSoon = allStates
    .filter((s) => s.status === 'due_soon')
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''));

  const stable = allStates.filter((s) => s.status === 'stable');

  const groups: ObjectiveReviewGroup[] = objectives.map((objective) => {
    const groupItems = allStates.filter(
      (s) => s.objectiveId === objective.id && s.status !== 'unscheduled'
    );
    const dueCount = groupItems.filter(
      (s) => s.status === 'overdue' || s.status === 'due_soon'
    ).length;
    const stableCount = groupItems.filter((s) => s.status === 'stable').length;
    let status: ReviewStatus = 'unscheduled';
    if (groupItems.some((s) => s.status === 'overdue')) status = 'overdue';
    else if (groupItems.some((s) => s.status === 'due_soon')) status = 'due_soon';
    else if (stableCount > 0) status = 'stable';

    return { objective, status, dueCount, stableCount, items: groupItems };
  });

  return {
    dueNow,
    dueSoon,
    stable,
    groups,
    nextRecommendedReview: dueNow[0] ?? dueSoon[0]
  };
}

export function buildReviewQueue(
  session: Session,
  now?: Date,
  options?: { recoveryMode?: boolean; reviewLoad?: ReviewLoadPreset }
): ReviewQueueSummary {
  const effectiveNow = now ?? new Date();
  const recoveryMode = readActiveRecoveryMode(options?.recoveryMode);
  const reviewLoad = options?.reviewLoad ?? getReviewLoadPreference();
  const bucketKey = makeReviewCacheBucket(effectiveNow, recoveryMode, reviewLoad);
  const useCache = !now;
  if (useCache) {
    const cached = reviewQueueCache.get(session);
    if (cached && cached.bucketKey === bucketKey) return cached.value;
  }

  const precomputed = projectCardsByModalityFromSession(session, recoveryMode);
  const result = buildReviewQueueFromCards(session, precomputed, effectiveNow, { reviewLoad });

  if (useCache) {
    reviewQueueCache.set(session, { bucketKey, value: result });
  }
  return result;
}

export function reviewSummaryForItem(
  session: Session,
  itemId: string,
  precomputedCards?: Record<string, PrecomputedFsrsCard>,
  modality?: Modality
): ItemReviewState | undefined {
  if (session.attempts.length === 0) return undefined;

  const now = new Date();
  const recoveryMode = readActiveRecoveryMode();
  const reviewLoad = getReviewLoadPreference();
  const bucketKey = makeReviewCacheBucket(now, recoveryMode, reviewLoad);

  const cached = !precomputedCards && !modality ? itemReviewCache.get(session) : undefined;
  let perSessionMap = cached && cached.bucketKey === bucketKey ? cached.value : undefined;

  if (!perSessionMap) {
    const cards = precomputedCards ?? projectCardsByModalityFromSession(session, recoveryMode);
    const queue = buildReviewQueueFromCards(session, cards, now, { reviewLoad });
    const allEntries = [...queue.dueNow, ...queue.dueSoon, ...queue.stable];

    if (modality) {
      return allEntries.find((e) => e.item.id === itemId && e.modality === modality);
    }

    perSessionMap = new Map<string, ItemReviewState | null>();
    for (const entry of allEntries) {
      const prev = perSessionMap.get(entry.item.id);
      // Criterio conservador entre modalidades practicadas: estabilidad mínima (nunca última que sobrescribe ni máxima)
      if (!prev || entry.stabilityDays < prev.stabilityDays) {
        perSessionMap.set(entry.item.id, entry);
      }
    }
    if (!precomputedCards) {
      itemReviewCache.set(session, { bucketKey, value: perSessionMap });
    }
  }

  return perSessionMap.get(itemId) ?? undefined;
}

export function allReviewableItemsCount(): number {
  return items.length;
}

export function objectiveTitleFor(objectiveId: string): string {
  return objectiveFor(objectiveId)?.title ?? objectiveId;
}
