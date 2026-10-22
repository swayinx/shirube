import { teachingPublicationIssuesFromIndex as teachingPublicationIssues } from './teaching-index';
import { didacticUnits, learningPathLessonIds, lessonById, lessons, objectiveById, objectivePublicationIssues, reviewLessonIds, taskByLessonAndId, type Modality, type Task } from './catalog-runtime';
import selectionPolicy from './selection-policy.json';
import { activeLesson, evaluatedAttempts, evidenceRevisionMatches, independent, type Session } from './session';
import { listeningPracticeUsable } from './media';
import { textAudioRefsFor } from './texts';

export type CourseAccess = { access: 'preview' | 'published' };
export type MissingPrerequisite = { objectiveId: string; modality: Modality; reason: string };
export type IntroductionFact = { objectiveId: string; lessonId: string; source: 'lesson-introduction' | 'legacy-sin-fecha'; at?: string; presentationId?: string };
export type IndependentRecallFact = { objectiveId: string; modality: Modality; lessonId: string; attemptId: string; at: string };
export type LearningFacts = { introduced: IntroductionFact[]; independentRecall: IndependentRecallFact[] };
export type LessonEligibility = { eligible: boolean; missingPrerequisites: MissingPrerequisite[]; newObjectiveIds: string[]; reasons: string[] };
export type NextLearningStep = { lessonId: string | null; reason: string; kind: 'resume' | 'learn' | 'review' | 'complete' | 'blocked' };

const lessonEligibilityCache = new WeakMap<Session, Map<string, LessonEligibility>>();
const copyEligibility = (value: LessonEligibility): LessonEligibility => ({
  eligible: value.eligible,
  missingPrerequisites: value.missingPrerequisites.map(entry => ({ ...entry })),
  newObjectiveIds: [...value.newObjectiveIds],
  reasons: [...value.reasons],
});

const unique = <T,>(values: T[]) => [...new Set(values)];
type CachedLearningFacts = { facts: LearningFacts; introduced: Set<string>; recalled: Set<string> };
const factsCache = new WeakMap<Session, CachedLearningFacts>();

/** Proyección observada: presentar no acredita recuperación; una respuesta apoyada no es independiente. */
export function learningFacts(session: Session): LearningFacts {
  const cached = factsCache.get(session);
  if (cached) return cached.facts;
  const introduced: IntroductionFact[] = [];
  const presentations = session.presentations ?? [];
  for (const presentation of presentations) for (const objectiveId of presentation.objectiveIds) {
    introduced.push({ objectiveId, lessonId: presentation.lessonId, source: 'lesson-introduction', at: presentation.at, presentationId: presentation.id });
  }

  // Las sesiones v1 sin evento conservan una señal sin fecha a partir de ruta terminada o práctica activa.
  const explicitLessons = new Set(presentations.map(presentation => presentation.lessonId));
  const legacyLessons = unique([...session.completed, ...(session.phase === 'practice' ? [lessons[session.lessonIndex].id] : []),
    ...(session.pausedActivities??[]).filter(checkpoint=>checkpoint.phase==='practice').map(checkpoint=>checkpoint.lessonId)]);
  for (const lessonId of legacyLessons) {
    const lesson = lessonById.get(lessonId);
    if (!lesson || lesson.review) continue;
    if (explicitLessons.has(lesson.id)) continue;
    for (const objectiveId of lesson.introducedObjectiveIds) introduced.push({ objectiveId, lessonId, source: 'legacy-sin-fecha' });
  }

  const independentRecall: IndependentRecallFact[] = [];
  for (const { attempt, outcome } of evaluatedAttempts(session)) {
    if (outcome !== 'correct' || !independent(attempt)) continue;
    const task = taskByLessonAndId.get(attempt.lessonId)?.get(attempt.taskId);
    if (task && (task.itemId !== attempt.itemId || task.kind !== attempt.kind || task.mode !== attempt.mode
      || !evidenceRevisionMatches(attempt, task))) continue;
    const objective = task && task.itemId === attempt.itemId && objectiveById.get(attempt.objectiveId ?? task.objectiveId);
    if (objective) independentRecall.push({ objectiveId: objective.id, modality: objective.modality, lessonId: attempt.lessonId, attemptId: attempt.id, at: attempt.at });
  }
  const facts = { introduced, independentRecall };
  factsCache.set(session, {
    facts,
    introduced: new Set(introduced.map(fact => fact.objectiveId)),
    recalled: new Set(independentRecall.map(fact => fact.objectiveId)),
  });
  return facts;
}

function eligibilityForObjectives(objectiveIds: string[], session: Session, options: CourseAccess, review = false, localIntroducedObjectiveIds: readonly string[] = []): LessonEligibility {
  learningFacts(session);
  const indexedFacts = factsCache.get(session)!;
  const introduced = indexedFacts.introduced;
  const localIntroductions = new Set(localIntroducedObjectiveIds);
  const hasIntroduction = (id: string) => introduced.has(id) || localIntroductions.has(id);
  const recalled = indexedFacts.recalled;
  const missingPrerequisites: MissingPrerequisite[] = [];
  const eligibleObjectiveIds: string[] = [];

  for (const objectiveId of objectiveIds) {
    const objective = objectiveById.get(objectiveId);
    if (!objective) throw new RangeError(`Unknown course objective: ${objectiveId}`);
    const missing: MissingPrerequisite[] = [];
    for (const edge of objective.prerequisites) {
      const satisfied = edge.relation === 'introduced' ? hasIntroduction(edge.objectiveId) : recalled.has(edge.objectiveId);
      if (!satisfied) {
        missing.push({ objectiveId: edge.objectiveId, modality: edge.modality, reason: `${edge.reason} ${edge.relation === 'introduced' ? 'Falta presentar ese objetivo.' : 'Falta una recuperación independiente observada.'}` });
      }
    }
    missingPrerequisites.push(...missing);
    const reviewPresented = !review || hasIntroduction(objectiveId);
    if (review && !reviewPresented) missingPrerequisites.push({ objectiveId, modality: objective.modality, reason: 'Este repaso requiere que todos sus objetivos hayan sido presentados en una lección; el repaso no los introduce.' });
    if (missing.length === 0 && reviewPresented) eligibleObjectiveIds.push(objectiveId);
  }

  const publicationBlockedIds = unique(objectiveIds.filter(id => {
    const objective = objectiveById.get(id);
    return !objective || objectivePublicationIssues(objective).length > 0;
  }));
  const draftIds = publicationBlockedIds.filter(id => objectiveById.get(id)?.status !== 'published');
  const reasons: string[] = [];
  if (draftIds.length) reasons.push(options.access === 'preview'
    ? `${draftIds.length} objetivo(s) siguen en borrador; el acceso de vista previa no afirma revisión editorial.` : 'Publicación bloqueada: hay objetivos que siguen en borrador.');
  const reviewBlockedCount = publicationBlockedIds.length - draftIds.length;
  if (reviewBlockedCount) reasons.push(options.access === 'preview'
    ? `${reviewBlockedCount} objetivo(s) todavía requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`
    : `Publicación bloqueada: ${reviewBlockedCount} objetivo(s) requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`);
  if (missingPrerequisites.length) reasons.push(`${missingPrerequisites.length} requisito(s) por objetivo aún no están satisfechos.`);
  if (eligibleObjectiveIds.length && missingPrerequisites.length) reasons.push('La lección contiene objetivos disponibles y otros que aún esperan sus requisitos.');

  const publicationAllowed = options.access === 'preview' || publicationBlockedIds.length === 0;
  const eligible = publicationAllowed && eligibleObjectiveIds.length > 0;
  return {
    eligible,
    missingPrerequisites,
    newObjectiveIds: review || !publicationAllowed ? [] : eligibleObjectiveIds.filter(id => !introduced.has(id)),
    reasons,
  };
}

/** Evalúa una única tarea futura; habilita colas parciales sin atribuir al resto de una lección sus bases. */
function applyTaskAvailability(task: Task, result: LessonEligibility, options: CourseAccess): LessonEligibility {
  if (objectiveById.get(task.objectiveId)?.dimension !== 'listening-comprehension') return result;
  const audioRefs = task.textRef ? textAudioRefsFor(task.textRef) : task.audioRef ? [task.audioRef] : [];
  const media = audioRefs.map(audioRef => listeningPracticeUsable(audioRef, options.access));
  const reasons = media.flatMap(value => value.reasons);
  const usable = audioRefs.length > 0 && media.every(value => value.usable);
  return usable ? result : {
    ...result,
    eligible: false,
    reasons: unique([...result.reasons, `Escucha bloqueada: ${reasons.join('; ') || 'el pasaje no tiene audio declarado.'}`]),
  };
}

export function eligibilityForTask(task: Task, session: Session, options: CourseAccess, localIntroducedObjectiveIds: readonly string[] = []): LessonEligibility {
  const result = eligibilityForObjectives([task.objectiveId], session, options, task.mode === 'review', localIntroducedObjectiveIds);
  return applyTaskAvailability(task, result, options);
}

/** Una lección se ofrece como un todo solo cuando cada tarea que renderiza satisface sus requisitos. */
export function eligibilityForLesson(lessonId: string, session: Session, options: CourseAccess): LessonEligibility {
  const lesson = lessonById.get(lessonId);
  if (!lesson) throw new RangeError(`Unknown course lesson: ${lessonId}`);
  let cache = lessonEligibilityCache.get(session);
  if (!cache) { cache = new Map(); lessonEligibilityCache.set(session, cache); }
  const key = `${options.access}:${lessonId}`;
  let value = cache.get(key);
  if (!value) { value = assessLesson(lesson, session, options); cache.set(key, value); }
  return copyEligibility(value);
}

/** La sesión parcial solo renderiza sus tareas seleccionadas, validadas por el decodificador. */
export function eligibilityForActiveLesson(session:Session,options:CourseAccess):LessonEligibility {
  return assessLesson(activeLesson(session),session,options);
}

function assessLesson(lesson:typeof lessons[number],session:Session,options:CourseAccess):LessonEligibility {
  const localIntroducedObjectiveIds = lesson.review ? [] : lesson.introducedObjectiveIds;
  const objectiveEligibility = new Map<string, LessonEligibility>();
  const taskResults = lesson.tasks.map(task => {
    const key = `${task.objectiveId}\u0000${task.mode === 'review'}`;
    let result = objectiveEligibility.get(key);
    if (!result) {
      result = eligibilityForObjectives([task.objectiveId], session, options, task.mode === 'review', localIntroducedObjectiveIds);
      objectiveEligibility.set(key, result);
    }
    return applyTaskAvailability(task, result, options);
  });
  const missingPrerequisites = taskResults.flatMap(result => result.missingPrerequisites);
  const uniqueMissing = [...new Map(missingPrerequisites.map(requirement => [`${requirement.objectiveId}:${requirement.modality}:${requirement.reason}`, requirement])).values()];
  const targetIds = unique(lesson.tasks.map(task => task.objectiveId));
  const publicationBlockedCount = targetIds.filter(id => {
    const objective = objectiveById.get(id);
    return !objective || objectivePublicationIssues(objective).length > 0;
  }).length;
  const draftCount = targetIds.filter(id => objectiveById.get(id)?.status !== 'published').length;
  const reviewBlockedCount = publicationBlockedCount - draftCount;
  const teachingIssues=options.access==='published'?teachingPublicationIssues(lesson.id):[];
  const eligible = taskResults.length > 0 && taskResults.every(result => result.eligible)&&teachingIssues.length===0;
  const reasons: string[] = [...teachingIssues];
  if (draftCount) reasons.push(options.access === 'preview'
    ? `${draftCount} objetivo(s) siguen en borrador; el acceso de vista previa no afirma revisión editorial.` : 'Publicación bloqueada: hay objetivos que siguen en borrador.');
  if (reviewBlockedCount) reasons.push(options.access === 'preview'
    ? `${reviewBlockedCount} objetivo(s) todavía requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`
    : `Publicación bloqueada: ${reviewBlockedCount} objetivo(s) requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`);
  if (uniqueMissing.length) reasons.push(`${uniqueMissing.length} requisito(s) por objetivo aún no están satisfechos.`);
  if (!eligible && taskResults.some(result => result.eligible)) reasons.push('Solo algunas tareas están disponibles; la lección completa no se ofrece hasta satisfacer todos sus requisitos.');
  return {
    eligible,
    missingPrerequisites: uniqueMissing,
    newObjectiveIds: eligible ? unique(taskResults.flatMap(result => result.newObjectiveIds)) : [],
    reasons: unique(reasons),
  };
}

/** Sugerencia curricular determinista; no muta la sesión ni decide repasos vencidos. */
export function nextLearningStep(session: Session, options: CourseAccess): NextLearningStep {
  if (session.phase === 'practice') {
    const active = lessons[session.lessonIndex];
    const result = eligibilityForActiveLesson(session, options);
    if (options.access === 'published' && !result.eligible) return { lessonId: active.id, reason: 'Acceso publicado bloqueado: esta actividad aún necesita requisitos observados o revisión editorial aprobada. La sesión permanece intacta.', kind: 'blocked' };
    const note = !result.eligible ? ` La vista previa conserva el trabajo activo; faltan ${result.missingPrerequisites.length} requisito(s) o revisión editorial y reanudar no los acredita.` : '';
    return { lessonId: active.id, reason: `Estado de reanudación: conserva la pregunta activa.${note}`, kind: 'resume' };
  }
  if (session.phase === 'intro' && session.started) {
    const active = lessons[session.lessonIndex];
    if (active) {
      const result = eligibilityForActiveLesson(session, options);
      if (options.access === 'published' && !result.eligible) return { lessonId: active.id, reason: 'Acceso publicado bloqueado: esta actividad aún necesita requisitos observados o revisión editorial aprobada. La sesión permanece intacta.', kind: 'blocked' };
      const note = !result.eligible ? ` La vista previa conserva la introducción elegida; faltan ${result.missingPrerequisites.length} requisito(s) o revisión editorial y volver aquí no los acredita.` : '';
      return { lessonId: active.id, reason: `Estado de reanudación: conserva la introducción seleccionada.${note}`, kind: 'resume' };
    }
  }

  const pendingIds = learningPathLessonIds.filter(id => !session.completed.includes(id));
  if (pendingIds.length === 0) return { lessonId: null, reason: 'Terminaste el recorrido editorial de muestra; esto no acredita dominio.', kind: 'complete' };
  let selectedLessonId: string | undefined;
  const preferredTones = new Set(selectionPolicy.preferredNextStepUnitTones);
  for (const lessonId of pendingIds) {
    const result = eligibilityForLesson(lessonId, session, options);
    if (!result.eligible) continue;
    selectedLessonId ??= lessonId;
    const preferred = didacticUnits.some(unit => unit.lessons.includes(lessonId) && preferredTones.has(unit.coverTone))
      && (!selectionPolicy.preferredNextStepRequiresIndependentRecall || lessonById.get(lessonId)!.tasks.some(task =>
        objectiveById.get(task.objectiveId)?.prerequisites.some(edge => edge.relation === 'independent-recall')));
    if (preferred) { selectedLessonId = lessonId; break; }
  }
  if (selectedLessonId) {
    const result = eligibilityForLesson(selectedLessonId, session, options);
    const lesson = lessonById.get(selectedLessonId)!;
    const detail = result.reasons.length ? ` ${result.reasons.join(' ')}` : '';
    return { lessonId: selectedLessonId, reason: `${lesson.review ? 'Repaso de objetivos ya presentados.' : 'Siguiente contenido disponible según sus requisitos declarados.'}${detail}`, kind: lesson.review ? 'review' : 'learn' };
  }
  const blockedLessonId = pendingIds[0];
  const result = eligibilityForLesson(blockedLessonId, session, options);
  return { lessonId: blockedLessonId, reason: result.reasons.join(' ') || 'Los prerequisitos obligatorios declarados aún no están disponibles.', kind: 'blocked' };
}

/** Comprueba que el orden de recomendación referencia exactamente lecciones existentes una sola vez. */
export function validateLearningPath(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const lessonIds = new Set(lessons.map(lesson => lesson.id));
  if (new Set(learningPathLessonIds).size !== learningPathLessonIds.length) errors.push('El orden editorial contiene IDs de lección duplicados.');
  for (const id of learningPathLessonIds) if (!lessonIds.has(id)) errors.push(`El orden editorial referencia una lección inexistente: ${id}.`);
  for (const lesson of lessons) if (!lesson.reviewForUnitId && !lesson.reviewBank && !learningPathLessonIds.includes(lesson.id as typeof learningPathLessonIds[number])) errors.push(`Falta una lección del catálogo en el orden editorial: ${lesson.id}.`);
  for (const id of reviewLessonIds) if (!lessonIds.has(id) || !lessonById.get(id)?.review) errors.push(`ID de repaso ausente o no marcado como review: ${id}.`);
  for (const lesson of lessons) if (!!lesson.review !== reviewLessonIds.includes(lesson.id as typeof reviewLessonIds[number])) errors.push(`La clasificación de repaso no coincide para ${lesson.id}.`);
  for (const unit of didacticUnits) for (const id of unit.lessons) {
    if (!learningPathLessonIds.includes(id as typeof learningPathLessonIds[number])) errors.push(`La lección curricular ${id} de ${unit.id} falta del orden editorial.`);
    if (lessonById.get(id)?.review) errors.push(`Una ruta de repaso no puede convertirse en unidad: ${id}.`);
  }
  return { valid: errors.length === 0, errors };
}
