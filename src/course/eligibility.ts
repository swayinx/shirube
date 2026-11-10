import selectionPolicy from './selection-policy.json';
import {
  lessons,
  objectives,
  itemFor,
  lessonFor,
  type Lesson,
  type Objective
} from './catalog';
import { independent, type Session } from './session';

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

  const missingPrerequisiteIds = objective.prerequisiteObjectiveIds.filter((prereqId) => {
    const prereq = objectives.find((o) => o.id === prereqId);
    if (!prereq) return false;
    const prereqIndependent = session.attempts.filter(
      (a) => (a.objectiveId === prereq.id || prereq.itemIds.includes(a.itemId)) && independent(a)
    );
    return prereqIndependent.length < selectionPolicy.minIndependentAttemptsForMastery;
  });

  const requiredItems = Math.max(1, Math.ceil(objective.itemIds.length * 0.6));
  const isMastered =
    distinctItems.size >= requiredItems &&
    independentAttempts.length >= selectionPolicy.minIndependentAttemptsForMastery;

  let status: EligibilityStatus;
  let reason: string;

  if (isMastered) {
    status = 'mastered';
    reason = `Evidencia independiente verificada en ${distinctItems.size}/${objective.itemIds.length} elementos.`;
  } else if (missingPrerequisiteIds.length > 0) {
    status = 'locked';
    reason = `Requiere completar antes ${missingPrerequisiteIds.length} objetivo(s) previo(s).`;
  } else if (attemptsForObjective.length > 0) {
    status = 'in_progress';
    reason = `En práctica activa (${distinctItems.size}/${objective.itemIds.length} con recuerdo sin pistas).`;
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

export function evaluateLessonEligibility(
  session: Session,
  lesson: Lesson
): LessonEligibility {
  const lessonAttempts = session.attempts.filter((a) => a.lessonId === lesson.id || lesson.itemIds.includes(a.itemId));
  const independentItems = new Set(
    lessonAttempts.filter(independent).map((a) => a.itemId)
  );
  const presentedStepsCount = session.presentations.filter((p) => p.lessonId === lesson.id).length;

  const missingPrerequisiteLessonIds = lesson.prerequisiteLessonIds.filter((prereqId) => {
    if (session.completedLessonIds.includes(prereqId)) return false;
    const prereq = lessonFor(prereqId);
    if (!prereq) return false;
    const prereqInd = new Set(
      session.attempts
        .filter((a) => prereq.itemIds.includes(a.itemId) && independent(a))
        .map((a) => a.itemId)
    );
    return prereqInd.size < Math.ceil(prereq.itemIds.length * 0.6);
  });

  const isCompleted =
    session.completedLessonIds.includes(lesson.id) ||
    independentItems.size >= Math.max(1, Math.ceil(lesson.itemIds.length * 0.8));

  let status: EligibilityStatus;
  let reason: string;

  if (isCompleted) {
    status = 'mastered';
    reason = `Bloque consolidado (${independentItems.size}/${lesson.itemIds.length} elementos recuperados sin pistas).`;
  } else if (missingPrerequisiteLessonIds.length > 0) {
    const names = missingPrerequisiteLessonIds
      .map((id) => lessonFor(id)?.code ?? id)
      .join(', ');
    status = 'locked';
    reason = `Completa antes ${names} para asegurar la base necesaria.`;
  } else if (lessonAttempts.length > 0 || presentedStepsCount > 0 || session.currentLessonId === lesson.id) {
    status = 'in_progress';
    reason = `En curso: ${independentItems.size}/${lesson.itemIds.length} elementos verificados.`;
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
  assistedHits: number;
  status: 'unseen' | 'introduced' | 'practicing' | 'consolidated';
} {
  const item = itemFor(itemId);
  const presented = session.presentations.some((p) => p.itemId === itemId);
  const itemAttempts = session.attempts.filter((a) => a.itemId === itemId);
  const independentHits = itemAttempts.filter(independent).length;
  const assistedHits = itemAttempts.filter((a) => a.correct && (a.assisted || a.correction)).length;

  let status: 'unseen' | 'introduced' | 'practicing' | 'consolidated' = 'unseen';
  if (independentHits >= selectionPolicy.minIndependentAttemptsForMastery) {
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
    assistedHits,
    status
  };
}
