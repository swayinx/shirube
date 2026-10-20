import { didacticUnits, itemFor, lessons, objectives, type Lesson } from './catalog-runtime';
import {modalityLabels} from './labels';
export {modalityLabels} from './labels';
import { eligibilityForActiveLesson, eligibilityForLesson, learningFacts, nextLearningStep, type CourseAccess, type MissingPrerequisite } from './eligibility';
import { activeLesson, evaluateAttempt, independent, type Session } from './session';
import policy from './selection-policy.json';

if (policy.access !== 'preview' && policy.access !== 'published') throw new TypeError('Acceso curricular no reconocido.');
if (!Number.isSafeInteger(policy.maxSuggestions) || policy.maxSuggestions < 1) throw new TypeError('Límite de sugerencias no válido.');
if (!Number.isSafeInteger(policy.maxPreviewItems) || policy.maxPreviewItems < 1) throw new TypeError('Límite de ejemplos no válido.');
export const courseAccess: CourseAccess = { access: policy.access };
export const selectionPolicyVersion = policy.id;

export function prerequisiteDetails(requirements: MissingPrerequisite[]) {
  return [...new Map(requirements.map(requirement=>[requirement.objectiveId,requirement])).values()].map(requirement=>{
    const objective=objectives.find(candidate=>candidate.id===requirement.objectiveId);
    if(!objective)throw new Error('El requisito no tiene un objetivo declarado.');
    const item=itemFor(objective.itemId);
    const supportUnit=didacticUnits.find(unit=>unit.supportObjectiveIds?.includes(objective.id));
    const lesson=supportUnit?.lessons.map(id=>lessons.find(candidate=>candidate.id===id)).find((candidate):candidate is Lesson=>!!candidate&&candidate.introducedObjectiveIds.includes(objective.id))
      ??lessons.find(candidate=>!candidate.review&&candidate.introducedObjectiveIds.includes(objective.id));
    return {objectiveId:objective.id,form:item.form,reading:item.reading,label:modalityLabels[objective.modality],lessonId:lesson?.id};
  });
}

/** Datos de Inicio derivados de catálogo y eventos. No acredita habilidades ni genera intentos. */
export function courseOverview(session: Session, options: CourseAccess = courseAccess) {
  const active = activeLesson(session);
  const next = nextLearningStep(session, options);
  const target = next.kind==='resume'?active:lessons.find(lesson => lesson.id === next.lessonId) ?? active;
  const facts = learningFacts(session);
  const practiced = new Set<string>();
  const recovered = new Set(facts.independentRecall.map(fact => fact.objectiveId));
  for (const attempt of session.attempts) {
    if (evaluateAttempt(attempt).outcome === 'redirected') continue;
    const task = lessons.find(lesson => lesson.id === attempt.lessonId)?.tasks.find(task => task.id === attempt.taskId);
    if (task) practiced.add(task.objectiveId);
  }
  const candidates = lessons.filter(lesson => !session.completed.includes(lesson.id) && lesson.id !== next.lessonId)
    .map(lesson => ({ lesson, availability: eligibilityForLesson(lesson.id, session, options) }))
    .filter(candidate => candidate.availability.eligible)
    .slice(0, policy.maxSuggestions);
  const currentUnit = didacticUnits.find(unit => unit.lessons.includes(target.id));
  const counts = {
    attempts: session.attempts.length,
    practicedObjectives: practiced.size,
    independentCorrectObjectives: recovered.size,
    independentCorrectAttempts: session.attempts.filter(attempt => evaluateAttempt(attempt).outcome === 'correct' && independent(attempt)).length,
    reviewAttempts: session.attempts.filter(attempt => attempt.mode === 'review').length,
    introducedObjectives: new Set(facts.introduced.map(fact => fact.objectiveId)).size,
    courseUnits: didacticUnits.length,
    courseLessons: lessons.filter(lesson => !lesson.review).length,
    courseReviews: lessons.filter(lesson => lesson.review).length,
    completedLessons: new Set(session.completed).size,
  };
  return {
    active, target, next, candidates, currentUnit, counts,
    targetEligibility: next.kind==='resume'?eligibilityForActiveLesson(session,options):eligibilityForLesson(target.id, session, options),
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
