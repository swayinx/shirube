import { createEmptyCard, fsrs, Rating, type Card, type FSRSParameters } from 'ts-fsrs';
import policy from './memory-policy.json';

export type MemoryRatingEvent = {
  id: string;
  at: string;
  objectiveId: string;
  modality: string;
  dimension: string;
  outcome: 'correct' | 'wrong' | 'omitted';
};

export type SerializedFsrsCard = Omit<Card, 'due' | 'last_review'> & {
  due: string;
  last_review?: string;
};

export type MemoryProjection = {
  schema: 'shirube.memory-projection.v1';
  policyVersion: string;
  packageVersion: string;
  modelVersion: string;
  cards: Record<string, {
    objectiveId: string;
    modality: string;
    dimension: string;
    dueAt: string;
    lastReviewAt: string;
    card: SerializedFsrsCard;
    lastEventId: string;
    reviewCount: number;
  }>;
  duplicateEventCount: number;
};

const scheduler = fsrs(policy.parameters as FSRSParameters);
const eventIdPattern = /^[^\u0000-\u001f\u007f]+$/;
const timestampPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/;

export function isValidMemoryTimestamp(value: string): boolean {
  const match = timestampPattern.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month, day, hour, minute, second, zone, offsetHour, offsetMinute] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const daysInMonth = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth[m - 1] &&
    Number(hour) <= 23 && Number(minute) <= 59 && Number(second) <= 59 &&
    (zone === 'Z' || (Number(offsetHour) <= 23 && Number(offsetMinute) <= 59));
}

function assertEvent(event: MemoryRatingEvent): void {
  if (!event || typeof event !== 'object') throw new TypeError('Memory event must be an object');
  for (const [field, value] of Object.entries({
    id: event.id,
    objectiveId: event.objectiveId,
    modality: event.modality,
    dimension: event.dimension,
  })) {
    if (typeof value !== 'string' || !value.trim() || !eventIdPattern.test(value)) {
      throw new TypeError(`Invalid memory event ${field}`);
    }
  }
  if (typeof event.at !== 'string' || !isValidMemoryTimestamp(event.at)) {
    throw new TypeError(`Invalid memory event date: ${event.id}`);
  }
  if (!['correct', 'wrong', 'omitted'].includes(event.outcome)) {
    throw new TypeError(`Invalid memory event outcome: ${event.id}`);
  }
}

function serializeCard(card: Card): SerializedFsrsCard {
  const { due, last_review, ...state } = card;
  return {
    ...state,
    due: due.toISOString(),
    ...(last_review ? { last_review: last_review.toISOString() } : {}),
  };
}

/** Deterministically rebuilds objective-level FSRS state from eligible, evaluated attempts. */
export function projectMemory(events: readonly MemoryRatingEvent[]): MemoryProjection {
  const unique = new Map<string, MemoryRatingEvent>();
  let duplicateEventCount = 0;

  for (const event of events) {
    assertEvent(event);
    const previous = unique.get(event.id);
    if (previous) {
      if (previous.at !== event.at || previous.objectiveId !== event.objectiveId ||
          previous.modality !== event.modality || previous.dimension !== event.dimension ||
          previous.outcome !== event.outcome) {
        throw new Error(`Conflicting memory event ID: ${event.id}`);
      }
      duplicateEventCount++;
    } else {
      unique.set(event.id, event);
    }
  }

  const ordered = [...unique.values()].sort((a, b) =>
    Date.parse(a.at) - Date.parse(b.at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const cards: MemoryProjection['cards'] = Object.create(null) as MemoryProjection['cards'];

  for (const event of ordered) {
    const reviewAt = new Date(event.at);
    const previous = cards[event.objectiveId];
    if (previous && (previous.modality !== event.modality || previous.dimension !== event.dimension)) {
      throw new Error(`Conflicting memory metadata for objective: ${event.objectiveId}`);
    }
    const result = scheduler.next(
      previous ? {
        ...previous.card,
        due: new Date(previous.card.due),
        ...(previous.card.last_review ? { last_review: new Date(previous.card.last_review) } : {}),
      } as Card : createEmptyCard(reviewAt),
      reviewAt,
      event.outcome === 'correct' ? Rating.Good : Rating.Again,
    );
    const card = serializeCard(result.card);
    cards[event.objectiveId] = {
      objectiveId: event.objectiveId,
      modality: event.modality,
      dimension: event.dimension,
      dueAt: card.due,
      lastReviewAt: reviewAt.toISOString(),
      card,
      lastEventId: event.id,
      reviewCount: (previous?.reviewCount ?? 0) + 1,
    };
  }

  return {
    schema: 'shirube.memory-projection.v1',
    policyVersion: policy.policyVersion,
    packageVersion: policy.package.version,
    modelVersion: policy.modelVersion,
    cards,
    duplicateEventCount,
  };
}
