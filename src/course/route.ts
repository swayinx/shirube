import { teachingPublicationIssuesFromIndex as teachingPublicationIssues } from './teaching-index';
import { didacticUnits, lessonById, lessonIndexById, objectiveById, reviewLessonIds, unitById, type DidacticUnitSummary } from './catalog-runtime';
import { createCourseEvaluationContext, eligibilityForLessonInContext, objectivePublicationBlockedInContext, type CourseAccess, type CourseEvaluationContext, type LearningFacts, type LessonEligibility } from './eligibility';
import { type Attempt, type EvaluatedSessionAttempt, type Session } from './session';

export type RouteProgress = 'not-started'|'active'|'paused'|'completed';
export type ObjectiveEvidence = {
  objectiveId: string;
  introduced: LearningFacts['introduced'];
  independentRecall: LearningFacts['independentRecall'];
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
  level: string;
  editorialStatus: DidacticUnitSummary['status'];
  access: { mode: CourseAccess['access']; state: 'available'|'blocked'; eligibleLessonIds: string[]; blockedLessons: Array<{ lessonId: string; reasons: string[]; missingPrerequisites: LessonEligibility['missingPrerequisites'] }> };
  progress: { state: 'not-started'|'in-progress'|'completed'; completedLessonIds: string[]; activeLessonId?: string; pausedLessonIds: string[] };
  evidenceByObjective: ObjectiveEvidence[];
  lessons: RouteLesson[];
};
export type ReviewRoute = RouteLesson;
export type CourseRoute = { access: CourseAccess['access']; units: UnitRoute[]; reviews: ReviewRoute[] };

const unique = <T,>(values: T[]) => [...new Set(values)];
const objectiveIdsForLesson = (lessonId: string, context: RouteContext) => {
  const cached = context.objectiveIdsByLessonId.get(lessonId);
  if (cached) return cached;
  const lesson = lessonById.get(lessonId);
  const objectiveIds = unique([...(lesson?.introducedObjectiveIds ?? []), ...(lesson?.tasks.map(task => task.objectiveId) ?? [])]);
  context.objectiveIdsByLessonId.set(lessonId, objectiveIds);
  return objectiveIds;
};

type RouteContext = {
  evaluation: CourseEvaluationContext;
  completed: Set<string>;
  paused: Set<string>;
  attemptsByObjective: Map<string, EvaluatedSessionAttempt[]>;
  introducedByObjective: Map<string, ObjectiveEvidence['introduced']>;
  recalledByObjective: Map<string, ObjectiveEvidence['independentRecall']>;
  objectiveIdsByLessonId: Map<string, string[]>;
  editorialStatusByLessonId: Map<string, 'draft'|'published'>;
};

function routeContext(session: Session, evaluation: CourseEvaluationContext): RouteContext {
  const facts = evaluation.facts;
  const introducedByObjective = new Map<string, ObjectiveEvidence['introduced']>();
  const recalledByObjective = new Map<string, ObjectiveEvidence['independentRecall']>();
  const attemptsByObjective = evaluation.routeAttemptsByObjective;
  if (!attemptsByObjective) throw new TypeError('Route evaluation context is missing its attempt index.');
  const add = <T,>(map: Map<string, T[]>, key: string, value: T) => {
    const current = map.get(key);
    if (current) current.push(value);
    else map.set(key, [value]);
  };
  for (const fact of facts.introduced) add(introducedByObjective, fact.objectiveId, fact);
  for (const fact of facts.independentRecall) add(recalledByObjective, fact.objectiveId, fact);
  const context = {
    evaluation,
    completed: new Set(session.completed),
    paused: new Set((session.pausedActivities ?? []).map(checkpoint => checkpoint.lessonId)),
    attemptsByObjective,
    introducedByObjective,
    recalledByObjective,
    objectiveIdsByLessonId: new Map<string, string[]>(),
    editorialStatusByLessonId: new Map<string, 'draft'|'published'>(),
  };
  return context;
}

function progressForLesson(lessonId: string, session: Session, context: RouteContext): RouteProgress {
  if (session.started && session.phase !== 'complete' && lessonIndexById.get(lessonId) === session.lessonIndex) return 'active';
  if (context.paused.has(lessonId)) return 'paused';
  return context.completed.has(lessonId) ? 'completed' : 'not-started';
}

function lessonEditorialStatus(lessonId: string, context: RouteContext): 'draft'|'published' {
  const cached = context.editorialStatusByLessonId.get(lessonId);
  if (cached) return cached;
  const ids = objectiveIdsForLesson(lessonId, context);
  const status = teachingPublicationIssues(lessonId).length===0 && ids.length > 0 && ids.every(id => {
    const objective = objectiveById.get(id);
    return !!objective && !objectivePublicationBlockedInContext(id, context.evaluation);
  }) ? 'published' : 'draft';
  context.editorialStatusByLessonId.set(lessonId, status);
  return status;
}

function evidenceFor(objectiveIds: string[], context: RouteContext, projectionCache: Map<string, ObjectiveEvidence>): ObjectiveEvidence[] {
  return objectiveIds.map(objectiveId => {
    const cached = projectionCache.get(objectiveId);
    if (cached) return cached;
    const attempts = (context.attemptsByObjective.get(objectiveId) ?? []).map(({ attempt, outcome }) => {
      return { id: attempt.id, at: attempt.at, lessonId: attempt.lessonId, taskId: attempt.taskId, mode: attempt.mode, assisted: attempt.assisted, correction: attempt.correction, round: attempt.round, outcome };
    });
    const evidence = {
      objectiveId,
      introduced: context.introducedByObjective.get(objectiveId) ?? [],
      independentRecall: context.recalledByObjective.get(objectiveId) ?? [],
      attempts,
    };
    projectionCache.set(objectiveId, evidence);
    return evidence;
  });
}

function projectLesson(lessonId: string, session: Session, options: CourseAccess, context: RouteContext, evidenceCache: Map<string, ObjectiveEvidence>): RouteLesson {
  const lesson = lessonById.get(lessonId);
  if (!lesson) throw new RangeError(`Unknown course lesson: ${lessonId}`);
  const objectiveIds = objectiveIdsForLesson(lessonId, context);
  return {
    id: lesson.id,
    title: lesson.title,
    reference: lesson.reference,
    description: lesson.description,
    coverMediaId:lesson.coverMediaId,
    editorialStatus: lessonEditorialStatus(lessonId, context),
    access: eligibilityForLessonInContext(lessonId, options, context.evaluation),
    progress: progressForLesson(lessonId, session, context),
    objectiveIds,
    evidenceByObjective: evidenceFor(objectiveIds, context, evidenceCache),
  };
}

function projectUnit(unit: DidacticUnitSummary, session: Session, options: CourseAccess, context: RouteContext, evidenceCache: Map<string, ObjectiveEvidence>): UnitRoute {
  const projectedLessons = unit.lessons.map(lessonId => projectLesson(lessonId, session, options, context, evidenceCache));
  // Este conteo es histórico: repetir o pausar un tramo no borra su finalización previa.
  const completedLessonIds = unit.lessons.filter(lessonId => context.completed.has(lessonId));
  const activeLesson = projectedLessons.find(lesson => lesson.progress === 'active');
  const pausedLessonIds = projectedLessons.filter(lesson => lesson.progress === 'paused').map(lesson => lesson.id);
  const state = activeLesson || pausedLessonIds.length ? 'in-progress'
    : completedLessonIds.length === unit.lessons.length ? 'completed'
      : completedLessonIds.length ? 'in-progress' : 'not-started';
  const eligibleLessonIds = projectedLessons.filter(lesson => lesson.access.eligible).map(lesson => lesson.id);
  return {
    unit,
    level: unit.parts.map(part => part.editorialId.match(/^(F|N[1-5])\./u)?.[1]).find(Boolean) ?? 'F',
    editorialStatus: unit.status,
    access: {
      mode: options.access,
      state: eligibleLessonIds.length ? 'available' : 'blocked',
      eligibleLessonIds,
      blockedLessons: projectedLessons.filter(lesson => !lesson.access.eligible).map(lesson => ({ lessonId: lesson.id, reasons: lesson.access.reasons, missingPrerequisites: lesson.access.missingPrerequisites })),
    },
    progress: { state, completedLessonIds, ...(activeLesson ? { activeLessonId: activeLesson.id } : {}), pausedLessonIds },
    evidenceByObjective: evidenceFor([...unit.objectiveIds, ...(unit.supportObjectiveIds ?? [])], context, evidenceCache),
    lessons: projectedLessons,
  };
}

/** Read-model de unidades reales; no muta sesión y mantiene los repasos en una lista aparte. */
export function courseRoute(session: Session, options: CourseAccess): CourseRoute {
  const context = routeContext(session, createCourseEvaluationContext(session, 'route'));
  const evidenceCache = new Map<string, ObjectiveEvidence>();
  return {
    access: options.access,
    units: didacticUnits.map(unit => projectUnit(unit, session, options, context, evidenceCache)),
    reviews: reviewLessonIds.map(lessonId => projectLesson(lessonId, session, options, context, evidenceCache)),
  };
}

/** Proyecta una unidad concreta sin convertir su recorrido en dominio ni incluir rutas de repaso. */
export function unitRoute(unitId: string, session: Session, options: CourseAccess): UnitRoute {
  const unit = unitById.get(unitId);
  if (!unit) throw new RangeError(`Unknown didactic unit: ${unitId}`);
  return projectUnit(unit, session, options, routeContext(session, createCourseEvaluationContext(session, 'route')), new Map());
}
