import {
  itemFor,
  lessonFor,
  lessons,
  onCatalogHydrated,
  type Item,
  type Lesson
} from './catalog';
import {
  evaluateLessonEligibility,
  getEffectivePrerequisiteLessonIds
} from './eligibility';
import type { Session } from './session';

const JAPANESE_CHAR_RE = /[\u3041-\u3096\u30A1-\u30FA\u4E00-\u9FAF]/u;
const HIRAGANA_OR_KATAKANA_ONLY_RE = /^[\u3040-\u30FF\u3000-\u303F\s]+$/u;

export interface KnowledgeGateResult {
  eligible: boolean;
  reason:
    | 'ok'
    | 'unexposed'
    | 'future_lesson'
    | 'locked_lesson_prereqs'
    | 'missing_component_prereq';
  missingIds?: string[];
}

export interface PrerequisiteDagValidationReport {
  valid: boolean;
  totalLessons: number;
  missingPrerequisites: Array<{ lessonId: string; missingPrerequisiteId: string }>;
  cycles: string[][];
  forwardEdges: Array<{
    lessonId: string;
    lessonIndex: number;
    prerequisiteId: string;
    prerequisiteIndex: number;
  }>;
}

export interface DeckCardLike {
  item: Item;
  lessonId: string;
  phase: 'teaching' | 'practice' | 'review';
}

const LESSON_ORDER_BY_ID = new Map<string, number>();
const PRIMARY_LESSON_BY_ITEM_ID = new Map<string, Lesson>();
const CHAR_TO_EARLIEST_ITEM_ID = new Map<string, { itemId: string; lessonIndex: number }>();
const COMPONENT_PREREQS_CACHE = new Map<string, readonly string[]>();
const TRANSITIVE_PREREQS_CACHE = new Map<string, ReadonlySet<string>>();

function isAtomicCharacterItem(item: Item): boolean {
  if (
    item.kind === 'vowel' ||
    item.kind === 'k' ||
    item.kind === 'katakana' ||
    item.kind === 'kanji'
  ) {
    const chars = Array.from(item.jp ?? '');
    return chars.length === 1 && JAPANESE_CHAR_RE.test(chars[0]!);
  }
  const chars = Array.from(item.jp ?? '');
  return chars.length === 1 && JAPANESE_CHAR_RE.test(chars[0]!);
}

function rebuildPrerequisiteGraphIndexes(): void {
  LESSON_ORDER_BY_ID.clear();
  PRIMARY_LESSON_BY_ITEM_ID.clear();
  CHAR_TO_EARLIEST_ITEM_ID.clear();
  COMPONENT_PREREQS_CACHE.clear();
  TRANSITIVE_PREREQS_CACHE.clear();

  for (let lessonIndex = 0; lessonIndex < lessons.length; lessonIndex++) {
    const lesson = lessons[lessonIndex]!;
    LESSON_ORDER_BY_ID.set(lesson.id, lessonIndex);

    for (const itemId of lesson.itemIds) {
      if (!PRIMARY_LESSON_BY_ITEM_ID.has(itemId)) {
        PRIMARY_LESSON_BY_ITEM_ID.set(itemId, lesson);
      }

      const item = itemFor(itemId);
      if (!item || !isAtomicCharacterItem(item)) continue;
      const ch = Array.from(item.jp)[0]!;
      const existing = CHAR_TO_EARLIEST_ITEM_ID.get(ch);
      if (!existing || lessonIndex < existing.lessonIndex) {
        CHAR_TO_EARLIEST_ITEM_ID.set(ch, { itemId: item.id, lessonIndex });
      }
    }
  }
}

rebuildPrerequisiteGraphIndexes();
onCatalogHydrated(() => {
  rebuildPrerequisiteGraphIndexes();
});

export function getLessonOrderIndex(lessonId: string): number {
  const cached = LESSON_ORDER_BY_ID.get(lessonId);
  if (cached !== undefined) return cached;
  const idx = lessons.findIndex((l) => l.id === lessonId);
  if (idx >= 0) {
    LESSON_ORDER_BY_ID.set(lessonId, idx);
  }
  return idx;
}

export function getPrimaryLessonForItem(itemId: string): Lesson | undefined {
  return PRIMARY_LESSON_BY_ITEM_ID.get(itemId);
}

export function getTransitivePrerequisiteLessonIds(lessonId: string): ReadonlySet<string> {
  const cached = TRANSITIVE_PREREQS_CACHE.get(lessonId);
  if (cached) return cached;

  const result = new Set<string>();
  const visiting = new Set<string>();

  const dfs = (currentId: string): void => {
    if (visiting.has(currentId)) return;
    const lesson = lessonFor(currentId);
    if (!lesson) return;
    visiting.add(currentId);
    for (const prereqId of getEffectivePrerequisiteLessonIds(lesson)) {
      if (prereqId === lessonId || result.has(prereqId)) continue;
      result.add(prereqId);
      dfs(prereqId);
    }
    visiting.delete(currentId);
  };

  dfs(lessonId);
  TRANSITIVE_PREREQS_CACHE.set(lessonId, result);
  return result;
}

export function areLessonPrerequisitesMet(lessonId: string, session: Session): boolean {
  const lesson = lessonFor(lessonId);
  if (!lesson) return false;
  return evaluateLessonEligibility(session, lesson).status !== 'locked';
}

export function getItemComponentPrerequisiteIds(itemId: string): readonly string[] {
  const cached = COMPONENT_PREREQS_CACHE.get(itemId);
  if (cached) return cached;

  const item = itemFor(itemId);
  const ownerLesson = getPrimaryLessonForItem(itemId);
  if (!item || !ownerLesson) {
    COMPONENT_PREREQS_CACHE.set(itemId, []);
    return [];
  }

  const ownerIndex = getLessonOrderIndex(ownerLesson.id);
  if (ownerIndex <= 0) {
    COMPONENT_PREREQS_CACHE.set(itemId, []);
    return [];
  }

  const sourceTexts: string[] = [item.jp ?? ''];
  if (item.reading && HIRAGANA_OR_KATAKANA_ONLY_RE.test(item.jp ?? '')) {
    sourceTexts.push(item.reading);
  }

  const prereqIds = new Set<string>();
  for (const text of sourceTexts) {
    for (const ch of Array.from(text)) {
      if (!JAPANESE_CHAR_RE.test(ch)) continue;
      const atomic = CHAR_TO_EARLIEST_ITEM_ID.get(ch);
      if (!atomic || atomic.itemId === itemId) continue;
      if (atomic.lessonIndex < ownerIndex) {
        prereqIds.add(atomic.itemId);
      }
    }
  }

  const result = Object.freeze(Array.from(prereqIds));
  COMPONENT_PREREQS_CACHE.set(itemId, result);
  return result;
}

export function evaluateItemKnowledgeGate(
  itemId: string,
  currentLesson: Lesson,
  session: Session,
  exposedIds: ReadonlySet<string>,
  taughtEarlierInDeck?: ReadonlySet<string>
): KnowledgeGateResult {
  const isKnown = (id: string): boolean =>
    exposedIds.has(id) || Boolean(taughtEarlierInDeck?.has(id));

  if (!isKnown(itemId)) {
    return { eligible: false, reason: 'unexposed' };
  }

  const inCurrentLesson = currentLesson.itemIds.includes(itemId);
  if (!inCurrentLesson) {
    const ownerLesson = getPrimaryLessonForItem(itemId);
    const currentIndex = getLessonOrderIndex(currentLesson.id);

    if (!ownerLesson) {
      return { eligible: false, reason: 'future_lesson' };
    }

    const ownerIndex = getLessonOrderIndex(ownerLesson.id);
    if (currentIndex < 0 || ownerIndex < 0 || ownerIndex >= currentIndex) {
      return { eligible: false, reason: 'future_lesson' };
    }

    if (!areLessonPrerequisitesMet(ownerLesson.id, session)) {
      return { eligible: false, reason: 'locked_lesson_prereqs' };
    }
  }

  const missingComponentIds = getItemComponentPrerequisiteIds(itemId).filter(
    (prereqId) => !isKnown(prereqId)
  );
  if (missingComponentIds.length > 0) {
    return {
      eligible: false,
      reason: 'missing_component_prereq',
      missingIds: missingComponentIds
    };
  }

  return { eligible: true, reason: 'ok' };
}

export function isItemEligibleForReviewInLesson(
  itemId: string,
  currentLesson: Lesson,
  session: Session,
  exposedIds: ReadonlySet<string>,
  taughtEarlierInDeck?: ReadonlySet<string>
): boolean {
  return evaluateItemKnowledgeGate(
    itemId,
    currentLesson,
    session,
    exposedIds,
    taughtEarlierInDeck
  ).eligible;
}

export function enforceDeckPrerequisiteInvariants<T extends DeckCardLike>(
  deck: T[],
  currentLesson: Lesson,
  session: Session,
  exposedIds: ReadonlySet<string>
): T[] {
  const knownOrTaught = new Set<string>(exposedIds);
  const currentLessonItemSet = new Set<string>(currentLesson.itemIds);
  const currentIndex = getLessonOrderIndex(currentLesson.id);
  const sanitized: T[] = [];

  for (const card of deck) {
    if (card.phase === 'teaching') {
      knownOrTaught.add(card.item.id);
      sanitized.push(card);
      continue;
    }

    if (!knownOrTaught.has(card.item.id)) {
      continue;
    }

    if (!currentLessonItemSet.has(card.item.id)) {
      const ownerLesson = getPrimaryLessonForItem(card.item.id);
      const ownerIndex = ownerLesson ? getLessonOrderIndex(ownerLesson.id) : -1;
      if (!ownerLesson || currentIndex < 0 || ownerIndex < 0 || ownerIndex >= currentIndex) {
        continue;
      }
      if (!areLessonPrerequisitesMet(ownerLesson.id, session)) {
        continue;
      }
      const missingComponents = getItemComponentPrerequisiteIds(card.item.id).filter(
        (prereqId) => !knownOrTaught.has(prereqId)
      );
      if (missingComponents.length > 0) {
        continue;
      }
    }

    sanitized.push(card);
  }

  return sanitized;
}

export function validatePrerequisiteDag(): PrerequisiteDagValidationReport {
  rebuildPrerequisiteGraphIndexes();

  const missingPrerequisites: PrerequisiteDagValidationReport['missingPrerequisites'] = [];
  const forwardEdges: PrerequisiteDagValidationReport['forwardEdges'] = [];
  const cycles: string[][] = [];

  const lessonById = new Map<string, Lesson>();
  const indexById = new Map<string, number>();
  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i]!;
    lessonById.set(lesson.id, lesson);
    indexById.set(lesson.id, i);
  }

  for (let i = 0; i < lessons.length; i++) {
    const lesson = lessons[i]!;
    const prereqs = getEffectivePrerequisiteLessonIds(lesson);
    for (const prereqId of prereqs) {
      const prereqIndex = indexById.get(prereqId);
      if (prereqIndex === undefined) {
        missingPrerequisites.push({ lessonId: lesson.id, missingPrerequisiteId: prereqId });
        continue;
      }
      if (prereqIndex >= i) {
        forwardEdges.push({
          lessonId: lesson.id,
          lessonIndex: i,
          prerequisiteId: prereqId,
          prerequisiteIndex: prereqIndex
        });
      }
    }
  }

  // DFS de 3 colores (0 = sin visitar, 1 = visitando, 2 = completado)
  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const seenCycleKeys = new Set<string>();

  const dfs = (lessonId: string): void => {
    color.set(lessonId, 1);
    stack.push(lessonId);

    const lesson = lessonById.get(lessonId);
    if (lesson) {
      for (const prereqId of getEffectivePrerequisiteLessonIds(lesson)) {
        if (!lessonById.has(prereqId)) continue;
        const c = color.get(prereqId) ?? 0;
        if (c === 1) {
          const start = stack.indexOf(prereqId);
          const cycle = start >= 0 ? [...stack.slice(start), prereqId] : [lessonId, prereqId];
          const key = [...cycle].sort().join('->');
          if (!seenCycleKeys.has(key)) {
            seenCycleKeys.add(key);
            cycles.push(cycle);
          }
        } else if (c === 0) {
          dfs(prereqId);
        }
      }
    }

    stack.pop();
    color.set(lessonId, 2);
  };

  for (const lesson of lessons) {
    if ((color.get(lesson.id) ?? 0) === 0) {
      dfs(lesson.id);
    }
  }

  return {
    valid: missingPrerequisites.length === 0 && cycles.length === 0 && forwardEdges.length === 0,
    totalLessons: lessons.length,
    missingPrerequisites,
    cycles,
    forwardEdges
  };
}
