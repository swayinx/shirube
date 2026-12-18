import { createEmptyCard, Rating, State, type Card as FsrsCard } from 'ts-fsrs';
import { createShirubeScheduler, MEMORY_POLICY } from './fsrs-scheduler';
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
  status: ReviewStatus;
  dueAt: string | null;
  lastReviewedAt: string | null;
  stabilityDays: number;
  difficulty: number;
  reps: number;
  lapses: number;
  independentCount: number;
  assistedCount: number;
  recommendedTask: Task;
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
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

export function resolveDailyReviewQuota(load: ReviewLoadPreset = getReviewLoadPreference()): number {
  const map = (reviewPolicy as { dailyReviewQuotaByLoad?: Record<string, number> })
    .dailyReviewQuotaByLoad;
  return map?.[load] ?? reviewPolicy.maxDailyRecommendedReviews ?? 30;
}

const normalScheduler = createShirubeScheduler(reviewPolicy.fsrsRequestRetention);
const recoveryScheduler = createShirubeScheduler(MEMORY_POLICY.recoveryRetention);

function readActiveRecoveryMode(explicit?: boolean): boolean {
  if (typeof explicit === 'boolean') return explicit;
  return readStorageSafe(FSRS_RECOVERY_KEY) === 'true';
}

function getReviewScheduler(recoveryMode: boolean) {
  return recoveryMode ? recoveryScheduler : normalScheduler;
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

function replayAttemptsWithFsrs(
  itemAttempts: Attempt[],
  referenceNow: Date,
  recoveryMode: boolean
): {
  card: FsrsCard;
  lastReviewedAt: string | null;
} {
  const scheduler = getReviewScheduler(recoveryMode);
  const sorted = [...itemAttempts].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
  const firstAt = sorted[0] ? new Date(sorted[0].at) : referenceNow;
  let card: FsrsCard = createEmptyCard(firstAt);

  for (const att of sorted) {
    const attemptDate = new Date(att.at);
    // Los aciertos asistidos o tras corrección no avanzan estabilidad ni simulan dominio independiente
    if (att.correct && (att.assisted || att.correction)) {
      continue;
    }
    let rating = Rating.Again;
    if (att.rating === 'Easy' && independent(att)) {
      rating = Rating.Easy;
    } else if (att.rating === 'Good' && independent(att)) {
      rating = Rating.Good;
    } else if (att.rating === 'Again' || !att.correct) {
      rating = Rating.Again;
    } else if (independent(att)) {
      rating = Rating.Good;
    } else {
      continue;
    }
    const scheduled = scheduler.repeat(card, attemptDate);
    card = scheduled[rating].card;
  }

  return {
    card,
    lastReviewedAt: sorted.length > 0 ? sorted[sorted.length - 1].at : null
  };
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
}

function objectiveModalityToCardKeys(itemId: string, modality: Modality): string[] {
  if (modality === 'listening') return [`${itemId}::listening`];
  if (modality === 'production' || modality === 'keyboard' || modality === 'handwriting') {
    return [`${itemId}::production`, `${itemId}::grammar-cloze`];
  }
  return [`${itemId}::reading-meaning`, `${itemId}::kanji-reading`, `${itemId}::kana-reading`];
}

function selectPrecomputedCard(
  cardsByModality: Record<string, PrecomputedFsrsCard>,
  itemId: string,
  modality: Modality
): PrecomputedFsrsCard | undefined {
  const candidates = objectiveModalityToCardKeys(itemId, modality)
    .map((k) => cardsByModality[k])
    .filter((c): c is PrecomputedFsrsCard => Boolean(c));
  if (candidates.length === 0) return undefined;
  return candidates.sort((a, b) => a.stabilityDays - b.stabilityDays)[0];
}

/**
 * Construye la cola de repasos consumiendo directamente las tarjetas FSRS precomputadas
 * por (itemId, modality) — sin re-ejecutar replayAttemptsWithFsrs (fuente única de verdad).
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

      const pre = selectPrecomputedCard(fsrsCardsByItemModality, itemId, objective.modality);
      const itemAttempts = attemptsByItem.get(itemId) ?? [];

      if (!pre) {
        allStates.push({
          item,
          objectiveId: objective.id,
          modality: objective.modality,
          status: 'unscheduled',
          dueAt: null,
          lastReviewedAt: null,
          stabilityDays: 0,
          difficulty: 0,
          reps: 0,
          lapses: 0,
          independentCount: 0,
          assistedCount: 0,
          recommendedTask: buildReviewTask(item, objective)
        });
        continue;
      }

      const dueTime = Date.parse(pre.dueIso);
      const hoursUntilDue = (dueTime - nowTime) / (1000 * 60 * 60);
      const independentCount = itemAttempts.filter(independent).length;
      const assistedCount = itemAttempts.filter(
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
        status,
        dueAt: pre.dueIso,
        lastReviewedAt: pre.lastReviewIso,
        stabilityDays: Number(pre.stabilityDays.toFixed(1)),
        difficulty: Number(pre.difficulty.toFixed(1)),
        reps: pre.reps,
        lapses: pre.lapses,
        independentCount,
        assistedCount,
        recommendedTask: buildReviewTask(item, objective)
      });
    }
  }

  const dailyQuota = resolveDailyReviewQuota(reviewLoad);
  const dueNow = allStates
    .filter((s) => s.status === 'overdue')
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''))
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
  const allStates: ItemReviewState[] = [];
  const seenItemIds = new Set<string>();

  // Pre-index attempts by itemId for O(1) lookup instead of O(N*M) filtering
  const attemptsByItem = new Map<string, Attempt[]>();
  for (const att of session.attempts) {
    const list = attemptsByItem.get(att.itemId);
    if (list) {
      list.push(att);
    } else {
      attemptsByItem.set(att.itemId, [att]);
    }
  }

  for (const objective of objectives) {
    for (const itemId of objective.itemIds) {
      const dedupeKey = `${itemId}::${objective.modality}`;
      if (seenItemIds.has(dedupeKey)) continue;
      seenItemIds.add(dedupeKey);

      const item = itemFor(itemId);
      if (!item) continue;

      const itemAttempts = attemptsByItem.get(itemId) ?? [];

      if (itemAttempts.length === 0) {
        allStates.push({
          item,
          objectiveId: objective.id,
          modality: objective.modality,
          status: 'unscheduled',
          dueAt: null,
          lastReviewedAt: null,
          stabilityDays: 0,
          difficulty: 0,
          reps: 0,
          lapses: 0,
          independentCount: 0,
          assistedCount: 0,
          recommendedTask: buildReviewTask(item, objective)
        });
        continue;
      }

      const { card, lastReviewedAt } = replayAttemptsWithFsrs(
        itemAttempts,
        effectiveNow,
        recoveryMode
      );
      const independentCount = itemAttempts.filter(independent).length;
      const assistedCount = itemAttempts.filter((a) => a.correct && (a.assisted || a.correction)).length;
      const lastAttempt = itemAttempts[itemAttempts.length - 1];

      const dueTime = card.due.getTime();
      const nowTime = effectiveNow.getTime();
      const hoursUntilDue = (dueTime - nowTime) / (1000 * 60 * 60);

      let status: ReviewStatus = 'stable';
      if (!lastAttempt.correct || independentCount === 0 || dueTime <= nowTime) {
        status = 'overdue';
      } else if (hoursUntilDue <= reviewPolicy.urgentWindowHours || card.state === State.Learning || card.state === State.Relearning) {
        status = 'due_soon';
      }

      allStates.push({
        item,
        objectiveId: objective.id,
        modality: objective.modality,
        status,
        dueAt: card.due.toISOString(),
        lastReviewedAt,
        stabilityDays: Number(card.stability.toFixed(1)),
        difficulty: Number(card.difficulty.toFixed(1)),
        reps: card.reps,
        lapses: card.lapses,
        independentCount,
        assistedCount,
        recommendedTask: buildReviewTask(item, objective)
      });
    }
  }

  const dailyQuota = resolveDailyReviewQuota(reviewLoad);
  const dueNow = allStates
    .filter((s) => s.status === 'overdue')
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''))
    .slice(0, dailyQuota);

  const dueSoon = allStates
    .filter((s) => s.status === 'due_soon')
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''));

  const stable = allStates.filter((s) => s.status === 'stable');

  const groups: ObjectiveReviewGroup[] = objectives.map((objective) => {
    const groupItems = allStates.filter((s) => s.objectiveId === objective.id && s.status !== 'unscheduled');
    const dueCount = groupItems.filter((s) => s.status === 'overdue' || s.status === 'due_soon').length;
    const stableCount = groupItems.filter((s) => s.status === 'stable').length;

    let status: ReviewStatus = 'unscheduled';
    if (groupItems.some((s) => s.status === 'overdue')) {
      status = 'overdue';
    } else if (groupItems.some((s) => s.status === 'due_soon')) {
      status = 'due_soon';
    } else if (stableCount > 0) {
      status = 'stable';
    }

    return {
      objective,
      status,
      dueCount,
      stableCount,
      items: groupItems
    };
  });

  const result: ReviewQueueSummary = {
    dueNow,
    dueSoon,
    stable,
    groups,
    nextRecommendedReview: dueNow[0] ?? dueSoon[0]
  };

  if (useCache) {
    reviewQueueCache.set(session, { bucketKey, value: result });
  }
  return result;
}

export function reviewSummaryForItem(session: Session, itemId: string): ItemReviewState | undefined {
  if (session.attempts.length === 0) return undefined;

  const now = new Date();
  const recoveryMode = readActiveRecoveryMode();
  const reviewLoad = getReviewLoadPreference();
  const bucketKey = makeReviewCacheBucket(now, recoveryMode, reviewLoad);

  const cached = itemReviewCache.get(session);
  let perSessionMap = cached && cached.bucketKey === bucketKey ? cached.value : undefined;
  if (!perSessionMap) {
    perSessionMap = new Map<string, ItemReviewState | null>();
    const queue = buildReviewQueue(session, undefined, { recoveryMode, reviewLoad });
    for (const entry of queue.dueNow) perSessionMap.set(entry.item.id, entry);
    for (const entry of queue.dueSoon) perSessionMap.set(entry.item.id, entry);
    for (const entry of queue.stable) perSessionMap.set(entry.item.id, entry);
    itemReviewCache.set(session, { bucketKey, value: perSessionMap });
  }

  return perSessionMap.get(itemId) ?? undefined;
}

export function allReviewableItemsCount(): number {
  return items.length;
}

export function objectiveTitleFor(objectiveId: string): string {
  return objectiveFor(objectiveId)?.title ?? objectiveId;
}
