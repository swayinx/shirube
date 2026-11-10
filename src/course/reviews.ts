import { createEmptyCard, fsrs, Rating, State, type Card as FsrsCard } from 'ts-fsrs';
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

const scheduler = fsrs({
  request_retention: reviewPolicy.fsrsRequestRetention,
  maximum_interval: reviewPolicy.maximumIntervalDays
});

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

function replayAttemptsWithFsrs(itemAttempts: Attempt[], referenceNow: Date): {
  card: FsrsCard;
  lastReviewedAt: string | null;
} {
  const sorted = [...itemAttempts].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
  const firstAt = sorted[0] ? new Date(sorted[0].at) : referenceNow;
  let card: FsrsCard = createEmptyCard(firstAt);

  for (const att of sorted) {
    const attemptDate = new Date(att.at);
    let rating = Rating.Again;
    if (att.rating === 'Easy') {
      rating = Rating.Easy;
    } else if (att.rating === 'Good') {
      rating = Rating.Good;
    } else if (att.rating === 'Hard') {
      rating = Rating.Hard;
    } else if (att.rating === 'Again') {
      rating = Rating.Again;
    } else if (independent(att)) {
      rating = Rating.Good;
    } else if (att.correct && (att.assisted || att.correction)) {
      rating = Rating.Hard;
    }
    const scheduled = scheduler.repeat(card, attemptDate);
    card = scheduled[rating].card;
  }

  return {
    card,
    lastReviewedAt: sorted.length > 0 ? sorted[sorted.length - 1].at : null
  };
}

const reviewQueueCache = new WeakMap<Session, ReviewQueueSummary>();
const itemReviewCache = new WeakMap<Session, Map<string, ItemReviewState | null>>();

export function buildReviewQueue(session: Session, now?: Date): ReviewQueueSummary {
  const useCache = !now;
  if (useCache) {
    const cached = reviewQueueCache.get(session);
    if (cached) return cached;
  }

  const effectiveNow = now ?? new Date();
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
      if (seenItemIds.has(itemId)) continue;
      seenItemIds.add(itemId);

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

      const { card, lastReviewedAt } = replayAttemptsWithFsrs(itemAttempts, effectiveNow);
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

  const dueNow = allStates
    .filter((s) => s.status === 'overdue')
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''))
    .slice(0, reviewPolicy.maxDailyRecommendedReviews);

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
    reviewQueueCache.set(session, result);
  }
  return result;
}

export function reviewSummaryForItem(session: Session, itemId: string): ItemReviewState | undefined {
  if (session.attempts.length === 0) return undefined;

  let perSessionMap = itemReviewCache.get(session);
  if (!perSessionMap) {
    perSessionMap = new Map<string, ItemReviewState | null>();
    const queue = buildReviewQueue(session);
    for (const entry of queue.dueNow) perSessionMap.set(entry.item.id, entry);
    for (const entry of queue.dueSoon) perSessionMap.set(entry.item.id, entry);
    for (const entry of queue.stable) perSessionMap.set(entry.item.id, entry);
    itemReviewCache.set(session, perSessionMap);
  }

  return perSessionMap.get(itemId) ?? undefined;
}

export function allReviewableItemsCount(): number {
  return items.length;
}

export function objectiveTitleFor(objectiveId: string): string {
  return objectiveFor(objectiveId)?.title ?? objectiveId;
}
