import { didacticUnits, itemFor, lessonById, lessons, objectiveById, taskByLessonAndId, type Lesson } from './catalog-runtime';
import {modalityLabels} from './labels';
export {modalityLabels} from './labels';
import { createCourseEvaluationContext, eligibilityForActiveLessonInContext, eligibilityForLessonInContext, nextLearningStepInContext, type CourseAccess, type MissingPrerequisite } from './eligibility';
import { activeLesson, evidenceRevisionMatches, independent, type Session } from './session';
import policy from './selection-policy.json';

if (policy.access !== 'preview' && policy.access !== 'published') throw new TypeError('Acceso curricular no reconocido.');
if (!Number.isSafeInteger(policy.maxSuggestions) || policy.maxSuggestions < 1) throw new TypeError('Límite de sugerencias no válido.');
if (!Number.isSafeInteger(policy.maxPreviewItems) || policy.maxPreviewItems < 1) throw new TypeError('Límite de ejemplos no válido.');
export const courseAccess: CourseAccess = { access: policy.access };
export const selectionPolicyVersion = policy.id;
const unitByLessonId = new Map(didacticUnits.flatMap(unit => unit.lessons.map(lessonId => [lessonId, unit] as const)));
const supportUnitByObjective = new Map(didacticUnits.flatMap(unit => (unit.supportObjectiveIds ?? []).map(objectiveId => [objectiveId, unit] as const)));
const introducingLessonByObjectiveId = new Map<string, Lesson>();
for (const lesson of lessons) if (!lesson.review) for (const objectiveId of lesson.introducedObjectiveIds) {
  if (!introducingLessonByObjectiveId.has(objectiveId)) introducingLessonByObjectiveId.set(objectiveId, lesson);
}

export function prerequisiteDetails(requirements: MissingPrerequisite[]) {
  return [...new Map(requirements.map(requirement=>[requirement.objectiveId,requirement])).values()].map(requirement=>{
    const objective=objectiveById.get(requirement.objectiveId);
    if(!objective)throw new Error('El requisito no tiene un objetivo declarado.');
    const item=itemFor(objective.itemId);
    const supportUnit=supportUnitByObjective.get(objective.id);
    const lesson=supportUnit?.lessons.map(id=>lessonById.get(id)).find((candidate):candidate is Lesson=>!!candidate&&candidate.introducedObjectiveIds.includes(objective.id))
      ??introducingLessonByObjectiveId.get(objective.id);
    return {objectiveId:objective.id,form:item.form,reading:item.reading,label:modalityLabels[objective.modality],lessonId:lesson?.id};
  });
}

/** Datos de Inicio derivados de catálogo y eventos. No acredita habilidades ni genera intentos. */
export function courseOverview(session: Session, options: CourseAccess = courseAccess) {
  const evaluation = createCourseEvaluationContext(session);
  const active = activeLesson(session);
  const next = nextLearningStepInContext(session, options, evaluation);
  const target = next.kind==='resume'?active:next.lessonId ? lessonById.get(next.lessonId) ?? active : active;
  const facts = evaluation.facts;
  const practiced = new Set<string>();
  const recovered = new Set(facts.independentRecall.map(fact => fact.objectiveId));
  const completed = new Set(session.completed);
  let independentCorrectAttempts = 0, reviewAttempts = 0;
  for (const { attempt, outcome } of evaluation.evaluatedAttempts) {
    const task = taskByLessonAndId.get(attempt.lessonId)?.get(attempt.taskId);
    if (outcome !== 'redirected') {
      if (task) practiced.add(task.objectiveId);
    }
    if (outcome === 'correct' && task && evidenceRevisionMatches(attempt, task) && independent(attempt)) independentCorrectAttempts++;
    if (attempt.mode === 'review') reviewAttempts++;
  }
  const candidates: Array<{ lesson: Lesson; availability: ReturnType<typeof eligibilityForLessonInContext> }> = [];
  for (const lesson of lessons) {
    if (candidates.length >= policy.maxSuggestions) break;
    if (completed.has(lesson.id) || lesson.id === next.lessonId) continue;
    const availability = eligibilityForLessonInContext(lesson.id, options, evaluation);
    if (availability.eligible) candidates.push({ lesson, availability });
  }
  const currentUnit = unitByLessonId.get(target.id);
  const counts = {
    attempts: session.attempts.length,
    practicedObjectives: practiced.size,
    independentCorrectObjectives: recovered.size,
    independentCorrectAttempts,
    reviewAttempts,
    introducedObjectives: new Set(facts.introduced.map(fact => fact.objectiveId)).size,
    courseUnits: didacticUnits.length,
    courseLessons: lessons.filter(lesson => !lesson.review).length,
    courseReviews: lessons.filter(lesson => lesson.review).length,
    completedLessons: completed.size,
  };
  return {
    active, target, next, candidates, currentUnit, counts,
    targetEligibility: next.kind==='resume'
      ? eligibilityForActiveLessonInContext(session, options, evaluation)
      : eligibilityForLessonInContext(target.id, options, evaluation),
    preview: options.access === 'preview',
    policyVersion: selectionPolicyVersion,
    started: session.started || session.attempts.length > 0,
    previewItems: target.items.slice(0,policy.maxPreviewItems),
  };
}

export function resumeDescription(session: Session, _lesson: Lesson) {
  if (session.phase === 'practice') return `Retoma la pregunta ${session.taskIndex + 1} de ${activeLesson(session).tasks.length}${session.feedback ? ' con su resultado' : ''}. Se conservan tu respuesta y las ayudas utilizadas.`;
  if (session.phase === 'complete') return 'Terminaste este tramo. Puedes revisar tus intentos y continuar con una actividad cuyos requisitos estén disponibles.';
  return 'Retoma la explicación antes de practicar.';
}
