import { teachingPublicationIssuesFromIndex as teachingPublicationIssues } from './teaching-index';
import { didacticUnits, lessons, objectivePublicationIssues, objectives, reviewLessonIds, type DidacticUnitSummary } from './catalog-runtime';
import { eligibilityForLesson, learningFacts, type CourseAccess, type LessonEligibility } from './eligibility';
import { evaluateAttempt, type Attempt, type Session } from './session';

export type RouteProgress = 'not-started'|'active'|'paused'|'completed';
export type ObjectiveEvidence = {
  objectiveId: string;
  introduced: ReturnType<typeof learningFacts>['introduced'];
  independentRecall: ReturnType<typeof learningFacts>['independentRecall'];
  attempts: Array<Pick<Attempt, 'id'|'at'|'lessonId'|'taskId'|'mode'|'assisted'|'correction'|'round'> & { outcome: Attempt['outcome'] }>;
};
export type RouteLesson = {
  id: string;
  title: string;
  reference: string;
  description: string;
  coverMediaId?:string;
  editorialStatus: 'draft'|'published';
  access: LessonEligibility;
  progress: RouteProgress;
  objectiveIds: string[];
  evidenceByObjective: ObjectiveEvidence[];
};
export type UnitRoute = {
  unit: DidacticUnitSummary;
  editorialStatus: DidacticUnitSummary['status'];
  access: { mode: CourseAccess['access']; state: 'available'|'blocked'; eligibleLessonIds: string[]; blockedLessons: Array<{ lessonId: string; reasons: string[]; missingPrerequisites: LessonEligibility['missingPrerequisites'] }> };
  progress: { state: 'not-started'|'in-progress'|'completed'; completedLessonIds: string[]; activeLessonId?: string; pausedLessonIds: string[] };
  evidenceByObjective: ObjectiveEvidence[];
  lessons: RouteLesson[];
};
export type ReviewRoute = RouteLesson;
export type CourseRoute = { access: CourseAccess['access']; units: UnitRoute[]; reviews: ReviewRoute[] };

const unique = <T,>(values: T[]) => [...new Set(values)];
const objectiveIdsForLesson = (lessonId: string) => {
  const lesson = lessons.find(candidate => candidate.id === lessonId);
  return unique([...(lesson?.introducedObjectiveIds ?? []), ...(lesson?.tasks.map(task => task.objectiveId) ?? [])]);
};

function progressForLesson(lessonId: string, session: Session): RouteProgress {
  if (session.started && session.phase !== 'complete' && lessons[session.lessonIndex]?.id === lessonId) return 'active';
  if (session.pausedActivities?.some(checkpoint => checkpoint.lessonId === lessonId)) return 'paused';
  return session.completed.includes(lessonId) ? 'completed' : 'not-started';
}

function lessonEditorialStatus(lessonId: string): 'draft'|'published' {
  const ids = objectiveIdsForLesson(lessonId);
  return teachingPublicationIssues(lessonId).length===0 && ids.length > 0 && ids.every(id => {
    const objective = objectives.find(candidate => candidate.id === id);
    return !!objective && objectivePublicationIssues(objective).length === 0;
  }) ? 'published' : 'draft';
}

function evidenceFor(objectiveIds: string[], session: Session): ObjectiveEvidence[] {
  const facts = learningFacts(session);
  return objectiveIds.map(objectiveId => {
    const attempts = session.attempts.flatMap(attempt => {
      const task = lessons.find(lesson => lesson.id === attempt.lessonId)?.tasks.find(candidate =>
        candidate.id === attempt.taskId && candidate.itemId === attempt.itemId && candidate.kind === attempt.kind && candidate.mode === attempt.mode);
      if (task?.objectiveId !== objectiveId) return [];
      const evaluated = evaluateAttempt(attempt);
      return [{ id: attempt.id, at: attempt.at, lessonId: attempt.lessonId, taskId: attempt.taskId, mode: attempt.mode, assisted: attempt.assisted, correction: attempt.correction, round: attempt.round, outcome: evaluated.outcome }];
    });
    return {
      objectiveId,
      introduced: facts.introduced.filter(fact => fact.objectiveId === objectiveId),
      independentRecall: facts.independentRecall.filter(fact => fact.objectiveId === objectiveId),
      attempts,
    };
  });
}

function projectLesson(lessonId: string, session: Session, options: CourseAccess): RouteLesson {
  const lesson = lessons.find(candidate => candidate.id === lessonId);
  if (!lesson) throw new RangeError(`Unknown course lesson: ${lessonId}`);
  const objectiveIds = objectiveIdsForLesson(lessonId);
  return {
    id: lesson.id,
    title: lesson.title,
    reference: lesson.reference,
    description: lesson.description,
    coverMediaId:lesson.coverMediaId,
    editorialStatus: lessonEditorialStatus(lessonId),
    access: eligibilityForLesson(lessonId, session, options),
    progress: progressForLesson(lessonId, session),
    objectiveIds,
    evidenceByObjective: evidenceFor(objectiveIds, session),
  };
}

function projectUnit(unit: DidacticUnitSummary, session: Session, options: CourseAccess): UnitRoute {
  const projectedLessons = unit.lessons.map(lessonId => projectLesson(lessonId, session, options));
  // Este conteo es histórico: repetir o pausar un tramo no borra su finalización previa.
  const completedLessonIds = unit.lessons.filter(lessonId => session.completed.includes(lessonId));
  const activeLesson = projectedLessons.find(lesson => lesson.progress === 'active');
  const pausedLessonIds = projectedLessons.filter(lesson => lesson.progress === 'paused').map(lesson => lesson.id);
  const state = activeLesson || pausedLessonIds.length ? 'in-progress'
    : completedLessonIds.length === unit.lessons.length ? 'completed'
      : completedLessonIds.length ? 'in-progress' : 'not-started';
  const eligibleLessonIds = projectedLessons.filter(lesson => lesson.access.eligible).map(lesson => lesson.id);
  return {
    unit,
    editorialStatus: unit.status,
    access: {
      mode: options.access,
      state: eligibleLessonIds.length ? 'available' : 'blocked',
      eligibleLessonIds,
      blockedLessons: projectedLessons.filter(lesson => !lesson.access.eligible).map(lesson => ({ lessonId: lesson.id, reasons: lesson.access.reasons, missingPrerequisites: lesson.access.missingPrerequisites })),
    },
    progress: { state, completedLessonIds, ...(activeLesson ? { activeLessonId: activeLesson.id } : {}), pausedLessonIds },
    evidenceByObjective: evidenceFor([...unit.objectiveIds, ...(unit.supportObjectiveIds ?? [])], session),
    lessons: projectedLessons,
  };
}

/** Read-model de unidades reales; no muta sesión y mantiene los repasos en una lista aparte. */
export function courseRoute(session: Session, options: CourseAccess): CourseRoute {
  return {
    access: options.access,
    units: didacticUnits.map(unit => projectUnit(unit, session, options)),
    reviews: reviewLessonIds.map(lessonId => projectLesson(lessonId, session, options)),
  };
}

/** Proyecta una unidad concreta sin convertir su recorrido en dominio ni incluir rutas de repaso. */
export function unitRoute(unitId: string, session: Session, options: CourseAccess): UnitRoute {
  const unit = didacticUnits.find(candidate => candidate.id === unitId);
  if (!unit) throw new RangeError(`Unknown didactic unit: ${unitId}`);
  return projectUnit(unit, session, options);
}
