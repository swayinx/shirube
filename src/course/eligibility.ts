import selectionPolicy from './selection-policy.json';
import reviewPolicy from './review-policy.json';
import {
  lessons,
  objectives,
  itemFor,
  lessonFor,
  type Lesson,
  type Objective
} from './catalog';
import { reviewSummaryForItem } from './reviews';
import { MEMORY_POLICY, type FsrsModalityKey } from './fsrs-scheduler';
import { independent, type Attempt, type Session } from './session';

const RECOGNITION_MODALITIES: readonly FsrsModalityKey[] = [
  'kanji-reading',
  'kana-reading',
  'reading-meaning'
];

/**
 * Desbloqueo escalonado fail-closed por modalidad derivada.
 * Usa umbrales declarativos por banda en `memory-policy.json` (`modalityUnlockMinStabilityDaysByBand`)
 * con respaldo global (`modalityUnlockMinStabilityDays`).
 * Si el ítem no tiene aún ninguna tarjeta de reconocimiento, bloquea modalidades derivadas.
 */
export function isDerivedModalityUnlockedForItem(params: {
  itemId: string;
  targetModality: FsrsModalityKey;
  fsrsCardsByItemModality: Record<string, { stabilityDays: number }>;
  stage?: string;
}): boolean {
  const { itemId, targetModality, fsrsCardsByItemModality, stage } = params;
  if (fsrsCardsByItemModality[`${itemId}::${targetModality}`]) return true;
  const bandThreshold = stage
    ? MEMORY_POLICY.modalityUnlockMinStabilityDaysByBand?.[stage]?.[targetModality]
    : undefined;
  const minStability =
    bandThreshold ?? MEMORY_POLICY.modalityUnlockMinStabilityDays?.[targetModality] ?? 0;
  if (minStability <= 0) return true;

  let maxRecognitionStability = -1;
  for (let i = 0; i < RECOGNITION_MODALITIES.length; i++) {
    const recCard = fsrsCardsByItemModality[`${itemId}::${RECOGNITION_MODALITIES[i]!}`];
    if (recCard && recCard.stabilityDays > maxRecognitionStability) {
      maxRecognitionStability = recCard.stabilityDays;
    }
  }
  if (maxRecognitionStability < 0) return false;
  return maxRecognitionStability >= minStability;
}

export const MIN_MASTERY_STABILITY_DAYS =
  (reviewPolicy as { minMasteryStabilityDays?: number }).minMasteryStabilityDays ?? 7;
export const MIN_MASTERY_DISTINCT_DAYS =
  (reviewPolicy as { minMasteryDistinctDays?: number }).minMasteryDistinctDays ?? 2;
export const MIN_MASTERY_INDEPENDENT_HITS =
  selectionPolicy.minIndependentAttemptsForMastery ?? 3;
const MIN_UNLOCK_INDEPENDENT_HITS =
  (selectionPolicy as { minIndependentAttemptsToUnlock?: number }).minIndependentAttemptsToUnlock ?? 1;

export function countDistinctIndependentDays(attempts: readonly Attempt[]): number {
  const days = new Set<string>();
  for (const att of attempts) {
    if (!independent(att)) continue;
    if (typeof att.at === 'string' && att.at.length >= 10) {
      days.add(att.at.slice(0, 10));
    }
  }
  return days.size;
}

export function isItemMasteredByPolicy(
  session: Session,
  itemId: string,
  requireStability = true
): boolean {
  const indepAttempts = session.attempts.filter(
    (a) => a.itemId === itemId && independent(a)
  );
  if (indepAttempts.length < MIN_MASTERY_INDEPENDENT_HITS) return false;
  if (countDistinctIndependentDays(indepAttempts) < MIN_MASTERY_DISTINCT_DAYS) return false;
  if (!requireStability) return true;
  const stabilityDays = reviewSummaryForItem(session, itemId)?.stabilityDays ?? 0;
  return stabilityDays >= MIN_MASTERY_STABILITY_DAYS;
}

export type EligibilityStatus = 'mastered' | 'ready' | 'in_progress' | 'locked';

export interface ObjectiveEligibility {
  objective: Objective;
  status: EligibilityStatus;
  independentSuccessCount: number;
  totalAttempts: number;
  distinctItemsPracticed: number;
  totalItems: number;
  missingPrerequisiteIds: string[];
  reason: string;
}

export interface LessonEligibility {
  lesson: Lesson;
  status: EligibilityStatus;
  missingPrerequisiteLessonIds: string[];
  presentedStepsCount: number;
  independentItemCount: number;
  totalItemCount: number;
  reason: string;
}

export function evaluateObjectiveEligibility(
  session: Session,
  objective: Objective
): ObjectiveEligibility {
  const attemptsForObjective = session.attempts.filter(
    (a) => a.objectiveId === objective.id || objective.itemIds.includes(a.itemId)
  );
  const independentAttempts = attemptsForObjective.filter(independent);
  const distinctItems = new Set(independentAttempts.map((a) => a.itemId));
  const masteredItemsCount = objective.itemIds.filter((id) =>
    isItemMasteredByPolicy(session, id, true)
  ).length;

  const missingPrerequisiteIds = objective.prerequisiteObjectiveIds.filter((prereqId) => {
    const prereq = objectives.find((o) => o.id === prereqId);
    if (!prereq) return false;
    const prereqIndependent = session.attempts.filter(
      (a) => (a.objectiveId === prereq.id || prereq.itemIds.includes(a.itemId)) && independent(a)
    );
    return prereqIndependent.length < MIN_UNLOCK_INDEPENDENT_HITS;
  });

  const requiredItems = Math.max(1, Math.ceil(objective.itemIds.length * 0.6));
  const isMastered = masteredItemsCount >= requiredItems;

  let status: EligibilityStatus;
  let reason: string;

  if (isMastered) {
    status = 'mastered';
    reason = `Dominio espaciado verificado en ${masteredItemsCount}/${objective.itemIds.length} elementos (≥${MIN_MASTERY_INDEPENDENT_HITS} aciertos, ≥${MIN_MASTERY_DISTINCT_DAYS} días y ≥${MIN_MASTERY_STABILITY_DAYS}d FSRS).`;
  } else if (missingPrerequisiteIds.length > 0) {
    status = 'locked';
    reason = `Requiere completar antes ${missingPrerequisiteIds.length} objetivo(s) previo(s).`;
  } else if (attemptsForObjective.length > 0) {
    status = 'in_progress';
    reason = `En práctica activa (${masteredItemsCount}/${objective.itemIds.length} dominados · ${distinctItems.size}/${objective.itemIds.length} con recuerdo sin pistas).`;
  } else {
    status = 'ready';
    reason = 'Prerrequisitos cumplidos; listo para aprender y practicar.';
  }

  return {
    objective,
    status,
    independentSuccessCount: independentAttempts.length,
    totalAttempts: attemptsForObjective.length,
    distinctItemsPracticed: distinctItems.size,
    totalItems: objective.itemIds.length,
    missingPrerequisiteIds,
    reason
  };
}

export function getEffectivePrerequisiteLessonIds(lesson: Lesson): string[] {
  if (lesson.prerequisiteLessonIds.length > 0) {
    return lesson.prerequisiteLessonIds;
  }
  const firstLessonId = lessons[0]?.id ?? 'lesson-f01-vocales';
  if (lesson.id === firstLessonId) {
    return [];
  }
  const idx = lessons.findIndex((l) => l.id === lesson.id);
  if (idx > 0) {
    return [lessons[idx - 1]!.id];
  }
  return [firstLessonId];
}

export function evaluateLessonEligibility(
  session: Session,
  lesson: Lesson
): LessonEligibility {
  const lessonAttempts = session.attempts.filter((a) => a.lessonId === lesson.id || lesson.itemIds.includes(a.itemId));
  const independentItems = new Set(
    lessonAttempts.filter(independent).map((a) => a.itemId)
  );
  const masteredLessonItemsCount = lesson.itemIds.filter((id) =>
    isItemMasteredByPolicy(session, id, true)
  ).length;
  const presentedStepsCount = session.presentations.filter((p) => p.lessonId === lesson.id).length;

  const effectivePrerequisiteIds = getEffectivePrerequisiteLessonIds(lesson);
  const missingPrerequisiteLessonIds = effectivePrerequisiteIds.filter((prereqId) => {
    if (session.completedLessonIds.includes(prereqId)) return false;
    const prereq = lessonFor(prereqId);
    if (!prereq) return true;
    const prereqInd = new Set(
      session.attempts
        .filter((a) => prereq.itemIds.includes(a.itemId) && independent(a))
        .map((a) => a.itemId)
    );
    return prereqInd.size < Math.ceil(prereq.itemIds.length * 0.6);
  });

  const requiredLessonItems = Math.max(1, Math.ceil(lesson.itemIds.length * 0.8));
  const isCompleted =
    session.completedLessonIds.includes(lesson.id) ||
    masteredLessonItemsCount >= requiredLessonItems;

  let status: EligibilityStatus;
  let reason: string;

  if (isCompleted) {
    status = 'mastered';
    reason = `Bloque consolidado (${masteredLessonItemsCount}/${lesson.itemIds.length} dominados con repaso espaciado).`;
  } else if (missingPrerequisiteLessonIds.length > 0) {
    const names = missingPrerequisiteLessonIds
      .map((id) => lessonFor(id)?.code ?? id)
      .join(', ');
    status = 'locked';
    reason = `Completa antes ${names} para asegurar la base necesaria.`;
  } else if (lessonAttempts.length > 0 || presentedStepsCount > 0 || session.currentLessonId === lesson.id) {
    status = 'in_progress';
    reason = `En curso: ${masteredLessonItemsCount}/${lesson.itemIds.length} dominados (${independentItems.size}/${lesson.itemIds.length} recuperados sin pistas).`;
  } else {
    status = 'ready';
    reason = 'Disponible para iniciar con introducción guiada y práctica escrita.';
  }

  return {
    lesson,
    status,
    missingPrerequisiteLessonIds,
    presentedStepsCount,
    independentItemCount: independentItems.size,
    totalItemCount: lesson.itemIds.length,
    reason
  };
}

export function allLessonEligibilities(session: Session): LessonEligibility[] {
  return lessons.map((lesson) => evaluateLessonEligibility(session, lesson));
}

export function itemMasterySummary(session: Session, itemId: string): {
  itemId: string;
  label: string;
  presented: boolean;
  attempts: number;
  independentHits: number;
  distinctDays: number;
  assistedHits: number;
  status: 'unseen' | 'introduced' | 'practicing' | 'consolidated';
} {
  const item = itemFor(itemId);
  const presented = session.presentations.some((p) => p.itemId === itemId);
  const itemAttempts = session.attempts.filter((a) => a.itemId === itemId);
  const independentHits = itemAttempts.filter(independent).length;
  const distinctDays = countDistinctIndependentDays(itemAttempts);
  const assistedHits = itemAttempts.filter((a) => a.correct && (a.assisted || a.correction)).length;

  let status: 'unseen' | 'introduced' | 'practicing' | 'consolidated' = 'unseen';
  if (
    independentHits >= MIN_MASTERY_INDEPENDENT_HITS &&
    distinctDays >= MIN_MASTERY_DISTINCT_DAYS
  ) {
    status = 'consolidated';
  } else if (itemAttempts.length > 0) {
    status = 'practicing';
  } else if (presented) {
    status = 'introduced';
  }

  return {
    itemId,
    label: item ? (item.meaning ? `${item.jp} (${item.meaning})` : `${item.jp} (${item.romaji})`) : itemId,
    presented,
    attempts: itemAttempts.length,
    independentHits,
    distinctDays,
    assistedHits,
    status
  };
}
