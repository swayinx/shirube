import {
  didacticUnits,
  items,
  lessons,
  objectives,
  lessonFor,
  teachingForLesson,
  unitFor,
  type DidacticUnit,
  type Lesson
} from './catalog';
import { allLessonEligibilities, evaluateObjectiveEligibility } from './eligibility';
import { buildReviewQueue } from './reviews';
import { activeLesson, independent, type Session } from './session';

export interface NextActionRecommendation {
  kind: 'resume_checkpoint' | 'review_due' | 'start_next_lesson' | 'practice_current';
  title: string;
  subtitle: string;
  reason: string;
  ctaLabel: string;
  lesson: Lesson;
  unit: DidacticUnit;
  dueReviewsCount: number;
}

export interface CourseOverview {
  activeLesson: Lesson;
  activeUnit: DidacticUnit;
  recommendation: NextActionRecommendation;
  totalItems: number;
  introducedItems: number;
  independentMasteredItems: number;
  totalObjectives: number;
  masteredObjectives: number;
  completedLessons: number;
  totalLessons: number;
  dueReviewsCount: number;
  dueSoonReviewsCount: number;
}

const overviewCache = new WeakMap<Session, CourseOverview>();

export function buildCourseOverview(session: Session): CourseOverview {
  const cached = overviewCache.get(session);
  if (cached) return cached;

  const currentLesson = activeLesson(session);
  const currentUnit = unitFor(currentLesson.unitId) ?? didacticUnits[0];
  const reviewQueue = buildReviewQueue(session);
  const eligibilities = allLessonEligibilities(session);

  const dueReviewsCount = reviewQueue.dueNow.length;
  const dueSoonReviewsCount = reviewQueue.dueSoon.length;

  const introducedItemSet = new Set<string>([
    ...session.presentations.map((p) => p.itemId),
    ...session.attempts.map((a) => a.itemId)
  ]);

  const independentItemSet = new Set<string>(
    session.attempts.filter(independent).map((a) => a.itemId)
  );

  const masteredObjectives = objectives.filter(
    (obj) => evaluateObjectiveEligibility(session, obj).status === 'mastered'
  ).length;

  const completedLessons = eligibilities.filter((e) => e.status === 'mastered').length;

  const checkpoint = session.checkpoints[currentLesson.id];
  const planSteps = teachingForLesson(currentLesson.id)?.steps.length ?? 0;

  let recommendation: NextActionRecommendation;

  if (dueReviewsCount >= 3) {
    const firstDue = reviewQueue.dueNow[0];
    const targetLesson =
      (firstDue ? lessonFor(firstDue.recommendedTask.lessonId) : undefined) ?? currentLesson;
    const targetUnit = unitFor(targetLesson.unitId) ?? currentUnit;
    recommendation = {
      kind: 'review_due',
      title: `Repasar ${dueReviewsCount} elementos pendientes de consolidación`,
      subtitle: `${targetUnit.code} · ${targetLesson.title}`,
      reason: 'Priorizamos estabilizar lo ya presentado antes de añadir carga nueva.',
      ctaLabel: 'Ir a repasos ahora',
      lesson: targetLesson,
      unit: targetUnit,
      dueReviewsCount
    };
  } else if (checkpoint && checkpoint.phase === 'practice' && checkpoint.taskIndex > 0) {
    recommendation = {
      kind: 'resume_checkpoint',
      title: `Retomar práctica: ${currentLesson.title}`,
      subtitle: `Pregunta ${checkpoint.taskIndex + 1} de ${currentLesson.tasks.length} · ${currentUnit.title}`,
      reason: 'Tienes una sesión de práctica activa guardada exactamente donde la dejaste.',
      ctaLabel: 'Continuar práctica',
      lesson: currentLesson,
      unit: currentUnit,
      dueReviewsCount
    };
  } else if (session.phase === 'teaching' && session.teachingStepIndex > 0 && session.teachingStepIndex < planSteps) {
    recommendation = {
      kind: 'resume_checkpoint',
      title: `Continuar introducción: ${currentLesson.title}`,
      subtitle: `Tarjeta ${session.teachingStepIndex + 1} de ${planSteps} · ${currentUnit.title}`,
      reason: 'Termina de revisar las tarjetas de presentación para pasar a la práctica sin modelo.',
      ctaLabel: 'Seguir viendo tarjetas',
      lesson: currentLesson,
      unit: currentUnit,
      dueReviewsCount
    };
  } else {
    const nextReady =
      eligibilities.find((e) => e.status === 'in_progress') ??
      eligibilities.find((e) => e.status === 'ready') ??
      eligibilities[0];
    const targetLesson = nextReady ? nextReady.lesson : lessons[0];
    const targetUnit = unitFor(targetLesson.unitId) ?? didacticUnits[0];
    const isFresh = session.attempts.length === 0 && session.presentations.length === 0;

    recommendation = {
      kind: isFresh ? 'start_next_lesson' : 'practice_current',
      title: isFresh
        ? `Empezar desde cero: ${targetLesson.title}`
        : `Continuar con ${targetLesson.code}: ${targetLesson.title}`,
      subtitle: `${targetUnit.code} · ${targetLesson.goal}`,
      reason: nextReady?.reason ?? 'Siguiente bloque desbloqueado en tu ruta didáctica.',
      ctaLabel: isFresh ? 'Empezar primera unidad' : 'Abrir bloque de estudio',
      lesson: targetLesson,
      unit: targetUnit,
      dueReviewsCount
    };
  }

  const result: CourseOverview = {
    activeLesson: currentLesson,
    activeUnit: currentUnit,
    recommendation,
    totalItems: items.length,
    introducedItems: introducedItemSet.size,
    independentMasteredItems: independentItemSet.size,
    totalObjectives: objectives.length,
    masteredObjectives,
    completedLessons,
    totalLessons: lessons.length,
    dueReviewsCount,
    dueSoonReviewsCount
  };
  overviewCache.set(session, result);
  return result;
}
