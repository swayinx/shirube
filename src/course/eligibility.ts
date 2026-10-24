import { lessonSelectionPriority, compareSelectionPriority } from './selection-priority';
import { isValidMemoryTimestamp, type MemoryRatingEvent } from './memory-scheduler';
import reviewPolicy from './review-policy.json';
import { teachingIndexForLesson, teachingPublicationIssuesFromIndex as teachingPublicationIssues } from './teaching-index';
import { didacticUnits, learningPathLessonIds, lessonById, lessons, objectiveById, objectiveIndexById, objectivePublicationIssues, reviewLessonIds, taskByLessonAndId, type Modality, type Objective, type Task } from './catalog-runtime';
import selectionPolicy from './selection-policy.json';
import { activeLesson, evaluatedAttempts, evidenceRevisionMatches, independent, type EvaluatedSessionAttempt, type Session } from './session';
import { listeningPracticeUsable, mediaResources } from './media';
import { textAudioRefsFor } from './texts';

export type CourseAccess = { access: 'preview' | 'published' };
export type MissingPrerequisite = { objectiveId: string; modality: Modality; reason: string };
export type IntroductionFact = { objectiveId: string; lessonId: string; source: 'lesson-introduction' | 'legacy-sin-fecha'; at?: string; presentationId?: string };
export type IndependentRecallFact = { objectiveId: string; modality: Modality; lessonId: string; attemptId: string; at: string };
export type LearningFacts = { introduced: IntroductionFact[]; independentRecall: IndependentRecallFact[] };
export type LessonEligibility = { eligible: boolean; missingPrerequisites: MissingPrerequisite[]; newObjectiveIds: string[]; reasons: string[] };
export type NextLearningStep = { lessonId: string | null; reason: string; kind: 'resume' | 'learn' | 'review' | 'complete' | 'blocked' };

const reviewIntroductionReason = 'Este repaso requiere que todos sus objetivos hayan sido presentados en una lección; el repaso no los introduce.';
const unique = <T,>(values: T[]) => [...new Set(values)];
type MissingPrerequisiteIdentity = number;
// Internal only: -(identity + 1) marks an introduction edge; recall uses identity.
// This keeps relation/local-introduction checks without allocating a descriptor per edge.
type UnmetPrerequisiteFact = number;
type LessonEligibilityEvaluation = Omit<LessonEligibility, 'missingPrerequisites'> & { missingPrerequisiteIds: MissingPrerequisiteIdentity[] };
export type ReviewEvaluationAttempt = EvaluatedSessionAttempt & { independentSuccess: boolean };
type EvaluationConsumer = 'route'|'reviews';
type LearningFactsIndex = {
  facts: LearningFacts;
  introduced: Set<string>;
  recalled: Set<string>;
  routeAttemptsByObjective?: Map<string, EvaluatedSessionAttempt[]>;
  reviewAttemptsByObjective?: Map<string, ReviewEvaluationAttempt[]>;
  memoryEvents?: MemoryRatingEvent[];
};
export type CourseEvaluationContext = LearningFactsIndex & {
  evaluatedAttempts: EvaluatedSessionAttempt[];
  publicationBlocked: Map<string, boolean>;
  unmetPrerequisiteFacts: Map<string, UnmetPrerequisiteFact[]>;
  missingPrerequisiteIndex: Map<number | string, Map<Modality, Map<number | string, MissingPrerequisiteIdentity>>>;
  missingPrerequisiteValues: MissingPrerequisite[];
  prerequisiteReasons: Map<string, [{ key: number; text: string }?, { key: number; text: string }?]>;
  prerequisiteReasonCount: number;
};

/** Proyección observada: presentar no acredita recuperación; una respuesta apoyada no es independiente. */
function indexLearningFacts(session: Session, attempts: EvaluatedSessionAttempt[], consumer?: EvaluationConsumer): LearningFactsIndex {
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
    for (const objectiveId of teachingIndexForLesson(lessonId)?.previousIntroducedObjectiveIds ?? lesson.introducedObjectiveIds) introduced.push({ objectiveId, lessonId, source: 'legacy-sin-fecha' });
  }

  const independentRecall: IndependentRecallFact[] = [];
  const routeAttemptsByObjective = consumer === 'route' ? new Map<string, EvaluatedSessionAttempt[]>() : undefined;
  const reviewAttemptsByObjective = consumer === 'reviews' ? new Map<string, ReviewEvaluationAttempt[]>() : undefined;
  const memoryEvents=consumer==='reviews'?[] as MemoryRatingEvent[]:undefined;
  const firstMemoryAttempt=new Map<string,Map<Task,Map<number|string,{evaluated:EvaluatedSessionAttempt;objective:Objective}>>>();
  const addAttempt = <T,>(index: Map<string, T[]>, objectiveId: string, value: T) => {
    const current = index.get(objectiveId);
    if (current) current.push(value);
    else index.set(objectiveId, [value]);
  };
  for (const evaluated of attempts) {
    const { attempt, outcome } = evaluated;
    const task = taskByLessonAndId.get(attempt.lessonId)?.get(attempt.taskId);
    if (!task || task.itemId !== attempt.itemId || task.kind !== attempt.kind || task.mode !== attempt.mode) continue;
    if (task.kind === 'open-response') continue;
    if (routeAttemptsByObjective) addAttempt(routeAttemptsByObjective, task.objectiveId, evaluated);
    if (!evidenceRevisionMatches(attempt, task)) continue;
    const objective = objectiveById.get(attempt.objectiveId ?? task.objectiveId);
    if (!objective) continue;
    if(memoryEvents&&Object.hasOwn(reviewPolicy.supportedDimensions,objective.dimension)) {
      let lessonAttempts=firstMemoryAttempt.get(attempt.lessonId);
      if(!lessonAttempts)firstMemoryAttempt.set(attempt.lessonId,lessonAttempts=new Map());
      let rounds=lessonAttempts.get(task);
      if(!rounds)lessonAttempts.set(task,rounds=new Map());
      const opportunity=attempt.opportunityId??attempt.round;
      const previous=rounds.get(opportunity)?.evaluated.attempt;
      const earlier=!previous||(attempt.at===previous.at?attempt.id<previous.id:Date.parse(attempt.at)<Date.parse(previous.at));
      if(earlier)rounds.set(opportunity,{evaluated,objective});
    }
    if (reviewAttemptsByObjective && attempt.outcome !== 'submitted-for-review') {
      addAttempt(reviewAttemptsByObjective, objective.id, { attempt, index: evaluated.index, outcome, independentSuccess: outcome === 'correct' && independent(attempt) });
    }
    if (outcome === 'correct' && independent(attempt)) {
      independentRecall.push({ objectiveId: objective.id, modality: objective.modality, lessonId: attempt.lessonId, attemptId: attempt.id, at: attempt.at });
    }
  }
  if(memoryEvents)for(const tasks of firstMemoryAttempt.values())for(const rounds of tasks.values())for(const {evaluated,objective} of rounds.values()) {
    const {attempt,outcome}=evaluated;
    if(independent(attempt)&&isValidMemoryTimestamp(attempt.at)&&(outcome==='correct'||outcome==='wrong'||outcome==='omitted'))memoryEvents.push({id:attempt.id,at:attempt.at,objectiveId:objective.id,modality:objective.modality,dimension:objective.dimension,outcome});
  }
  const facts = { introduced, independentRecall };
  return {
    facts,
    introduced: new Set(introduced.map(fact => fact.objectiveId)),
    recalled: new Set(independentRecall.map(fact => fact.objectiveId)),
    ...(routeAttemptsByObjective ? { routeAttemptsByObjective } : {}),
    ...(reviewAttemptsByObjective ? { reviewAttemptsByObjective, memoryEvents } : {}),
  };
}

export function learningFacts(session: Session): LearningFacts {
  return createCourseEvaluationContext(session).facts;
}

/** Fresh per projection: callers may mutate sessions or catalog data between synchronous calls. */
export function createCourseEvaluationContext(session: Session, consumer?: EvaluationConsumer): CourseEvaluationContext {
  const attempts = evaluatedAttempts(session);
  if(session.syncAttemptOrder){
    const order=new Map(session.syncAttemptOrder.map((id,index)=>[id,index]));
    attempts.sort((a,b)=>(order.get(a.attempt.id)??Infinity)-(order.get(b.attempt.id)??Infinity)||a.index-b.index);
    // These are fresh evaluation wrappers; raw attempt positions stay untouched.
    attempts.forEach((entry,index)=>{entry.index=index;});
  }
  return {
    ...indexLearningFacts(session, attempts, consumer),
    evaluatedAttempts: attempts,
    publicationBlocked: new Map(),
    unmetPrerequisiteFacts: new Map(),
    missingPrerequisiteIndex: new Map(),
    missingPrerequisiteValues: [],
    prerequisiteReasons: new Map(),
    prerequisiteReasonCount: 0,
  };
}

function missingPrerequisiteIdentity(objectiveId: string, modality: Modality, reason: string, context: CourseEvaluationContext, reasonKey: number | string = reason): MissingPrerequisiteIdentity {
  const objectiveIndex = objectiveIndexById.get(objectiveId);
  const objectiveKey = objectiveIndex ?? objectiveId;
  let byModality = context.missingPrerequisiteIndex.get(objectiveKey);
  if (!byModality) context.missingPrerequisiteIndex.set(objectiveKey, byModality = new Map());
  let byReason = byModality.get(modality);
  if (!byReason) byModality.set(modality, byReason = new Map());
  const existing = byReason.get(reasonKey);
  if (existing !== undefined) return existing;
  const identity = context.missingPrerequisiteValues.length;
  context.missingPrerequisiteValues.push({ objectiveId, modality, reason });
  byReason.set(reasonKey, identity);
  return identity;
}

function materializeEligibility(value: LessonEligibilityEvaluation, context: CourseEvaluationContext): LessonEligibility {
  return {
    eligible: value.eligible,
    missingPrerequisites: value.missingPrerequisiteIds.map(id => ({ ...context.missingPrerequisiteValues[id] })),
    newObjectiveIds: [...value.newObjectiveIds],
    reasons: [...value.reasons],
  };
}

function publicationBlocked(objectiveId: string, context: CourseEvaluationContext): boolean {
  if (context.publicationBlocked.has(objectiveId)) return context.publicationBlocked.get(objectiveId)!;
  const objective = objectiveById.get(objectiveId);
  const blocked = !objective || objective.status !== 'published' || objectivePublicationIssues(objective).length > 0;
  context.publicationBlocked.set(objectiveId, blocked);
  return blocked;
}

/** Resultado editorial invariante dentro de esta proyección; no incluye acceso, prerrequisitos ni medios. */
export function objectivePublicationBlockedInContext(objectiveId: string, context: CourseEvaluationContext): boolean {
  return publicationBlocked(objectiveId, context);
}

function unmetPrerequisiteFactsFor(objective: Objective, context: CourseEvaluationContext): UnmetPrerequisiteFact[] {
  if (context.unmetPrerequisiteFacts.has(objective.id)) return context.unmetPrerequisiteFacts.get(objective.id)!;
  const unmet: UnmetPrerequisiteFact[] = [];
  for (const edge of objective.prerequisites) {
    const satisfied = edge.relation === 'introduced' ? context.introduced.has(edge.objectiveId) : context.recalled.has(edge.objectiveId);
    if (satisfied) continue;
    // Reuse the exact formatted text within this operation; catalog reasons may
    // change before the next public projection, so this index never outlives it.
    let reasons = context.prerequisiteReasons.get(edge.reason);
    if (!reasons) context.prerequisiteReasons.set(edge.reason, reasons = []);
    const relationIndex = edge.relation === 'introduced' ? 0 : 1;
    const reason = reasons[relationIndex] ??= {
      key: context.prerequisiteReasonCount++,
      text: `${edge.reason} ${edge.relation === 'introduced' ? 'Falta presentar ese objetivo.' : 'Falta una recuperación independiente observada.'}`,
    };
    const identity = missingPrerequisiteIdentity(edge.objectiveId, edge.modality, reason.text, context, reason.key);
    unmet.push(edge.relation === 'introduced' ? -(identity + 1) : identity);
  }
  context.unmetPrerequisiteFacts.set(objective.id, unmet);
  return unmet;
}

function eligibilityForObjectives(objectiveIds: string[], options: CourseAccess, context: CourseEvaluationContext, review = false, localIntroductions: ReadonlySet<string> = new Set()): LessonEligibilityEvaluation {
  const indexedFacts = context;
  const introduced = indexedFacts.introduced;
  const hasIntroduction = (id: string) => introduced.has(id) || localIntroductions.has(id);
  const missingPrerequisiteIds: MissingPrerequisiteIdentity[] = [];
  const eligibleObjectiveIds: string[] = [];

  for (const objectiveId of objectiveIds) {
    const objective = objectiveById.get(objectiveId);
    if (!objective) throw new RangeError(`Unknown course objective: ${objectiveId}`);
    let missingCount = 0;
    for (const fact of unmetPrerequisiteFactsFor(objective, context)) {
      const identity = fact < 0 ? -fact - 1 : fact;
      if (fact < 0 && localIntroductions.has(context.missingPrerequisiteValues[identity].objectiveId)) continue;
      missingPrerequisiteIds.push(identity);
      missingCount++;
    }
    const reviewPresented = !review || hasIntroduction(objectiveId);
    if (review && !reviewPresented) {
      missingPrerequisiteIds.push(missingPrerequisiteIdentity(objective.id, objective.modality, reviewIntroductionReason, context));
      missingCount++;
    }
    if (missingCount === 0 && reviewPresented) eligibleObjectiveIds.push(objectiveId);
  }

  const publicationBlockedIds = unique(objectiveIds.filter(id => {
    return publicationBlocked(id, context);
  }));
  const draftIds = publicationBlockedIds.filter(id => objectiveById.get(id)?.status !== 'published');
  const reasons: string[] = [];
  if (draftIds.length) reasons.push(options.access === 'preview'
    ? `${draftIds.length} objetivo(s) siguen en borrador; el acceso de vista previa no afirma revisión editorial.` : 'Publicación bloqueada: hay objetivos que siguen en borrador.');
  const reviewBlockedCount = publicationBlockedIds.length - draftIds.length;
  if (reviewBlockedCount) reasons.push(options.access === 'preview'
    ? `${reviewBlockedCount} objetivo(s) todavía requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`
    : `Publicación bloqueada: ${reviewBlockedCount} objetivo(s) requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`);
  if (missingPrerequisiteIds.length) reasons.push(`${missingPrerequisiteIds.length} requisito(s) por objetivo aún no están satisfechos.`);
  if (eligibleObjectiveIds.length && missingPrerequisiteIds.length) reasons.push('La lección contiene objetivos disponibles y otros que aún esperan sus requisitos.');

  const publicationAllowed = options.access === 'preview' || publicationBlockedIds.length === 0;
  const eligible = publicationAllowed && eligibleObjectiveIds.length > 0;
  return {
    eligible,
    missingPrerequisiteIds,
    newObjectiveIds: review || !publicationAllowed ? [] : eligibleObjectiveIds.filter(id => !introduced.has(id)),
    reasons,
  };
}

/** Evalúa una única tarea futura; habilita colas parciales sin atribuir al resto de una lección sus bases. */
function taskListeningBlockReasons(task: Task, options: CourseAccess): string[] | undefined {
  if (objectiveById.get(task.objectiveId)?.dimension !== 'listening-comprehension') return undefined;
  const audioRefs = task.textRef ? textAudioRefsFor(task.textRef) : task.audioRef ? [task.audioRef] : [];
  const blocked = audioRefs.flatMap(audioRef => {
    const result = listeningPracticeUsable(audioRef, options.access);
    if (result.usable) return [];
    const resource = mediaResources.find(value => value.id === audioRef);
    const plannedReason = resource && (resource.status === 'planned' || !resource.file)
      ? (resource as typeof resource & { plannedReason?: string }).plannedReason
      : undefined;
    const detail = unique([...result.reasons, ...(plannedReason ? [plannedReason] : [])]).join('; ');
    return [`${audioRef}: ${detail || 'medio no utilizable.'}`];
  });
  return audioRefs.length > 0 && blocked.length === 0
    ? undefined
    : [`Escucha bloqueada: ${blocked.join('; ') || 'el pasaje no tiene audio declarado.'}`];
}

function applyTaskAvailability(task: Task, result: LessonEligibilityEvaluation, options: CourseAccess): LessonEligibilityEvaluation {
  const reasons = taskListeningBlockReasons(task, options);
  return reasons === undefined ? result : {
    ...result,
    eligible: false,
    reasons: unique([...result.reasons, ...reasons]),
  };
}

export function eligibilityForTask(task: Task, session: Session, options: CourseAccess, localIntroducedObjectiveIds: readonly string[] = []): LessonEligibility {
  return eligibilityForTaskInContext(task, options, createCourseEvaluationContext(session), localIntroducedObjectiveIds);
}

export function eligibilityForTaskInContext(task: Task, options: CourseAccess, context: CourseEvaluationContext, localIntroducedObjectiveIds: readonly string[] = []): LessonEligibility {
  const result = eligibilityForObjectives([task.objectiveId], options, context, task.mode === 'review', new Set(localIntroducedObjectiveIds));
  return materializeEligibility(applyTaskAvailability(task, result, options), context);
}

/** Una lección se ofrece como un todo solo cuando cada tarea que renderiza satisface sus requisitos. */
export function eligibilityForLesson(lessonId: string, session: Session, options: CourseAccess): LessonEligibility {
  return eligibilityForLessonInContext(lessonId, options, createCourseEvaluationContext(session));
}

export function eligibilityForLessonInContext(lessonId: string, options: CourseAccess, context: CourseEvaluationContext): LessonEligibility {
  const lesson = lessonById.get(lessonId);
  if (!lesson) throw new RangeError(`Unknown course lesson: ${lessonId}`);
  return materializeEligibility(assessLesson(lesson, options, context), context);
}

/** La sesión parcial solo renderiza sus tareas seleccionadas, validadas por el decodificador. */
export function eligibilityForActiveLesson(session:Session,options:CourseAccess):LessonEligibility {
  return eligibilityForActiveLessonInContext(session, options, createCourseEvaluationContext(session));
}

export function eligibilityForActiveLessonInContext(session:Session,options:CourseAccess,context:CourseEvaluationContext):LessonEligibility {
  return materializeEligibility(assessLesson(activeLesson(session), options, context), context);
}

function assessLesson(lesson:typeof lessons[number],options:CourseAccess,context:CourseEvaluationContext):LessonEligibilityEvaluation {
  const localIntroductions = new Set(lesson.review ? [] : lesson.introducedObjectiveIds);
  // A lesson only consumes availability, IDs and aggregate counts. Avoid
  // building and discarding a complete public result for each objective/mode.
  const objectiveEligibility = new Map<string, [boolean?, boolean?]>();
  const missingByIdentity = new Set<MissingPrerequisiteIdentity>();
  const newObjectiveIds = new Set<string>();
  let publicationBlockedCount = 0;
  let draftCount = 0;
  let allTasksEligible = lesson.tasks.length > 0;
  let anyTaskEligible = false;
  const mediaReasons: string[] = [];
  for (const task of lesson.tasks) {
    const objective = objectiveById.get(task.objectiveId);
    if (!objective) throw new RangeError(`Unknown course objective: ${task.objectiveId}`);
    let byMode = objectiveEligibility.get(task.objectiveId);
    if (!byMode) {
      objectiveEligibility.set(task.objectiveId, byMode = []);
      if (publicationBlocked(task.objectiveId, context)) publicationBlockedCount++;
      if (objective.status !== 'published') draftCount++;
    }
    const review = task.mode === 'review';
    const modeIndex = review ? 1 : 0;
    let objectiveEligible = byMode[modeIndex];
    if (objectiveEligible === undefined) {
      let missingCount = 0;
      for (const fact of unmetPrerequisiteFactsFor(objective, context)) {
        const identity = fact < 0 ? -fact - 1 : fact;
        if (fact < 0 && localIntroductions.has(context.missingPrerequisiteValues[identity].objectiveId)) continue;
        missingByIdentity.add(identity);
        missingCount++;
      }
      if (review && !context.introduced.has(task.objectiveId) && !localIntroductions.has(task.objectiveId)) {
        missingByIdentity.add(missingPrerequisiteIdentity(objective.id, objective.modality, reviewIntroductionReason, context));
        missingCount++;
      }
      objectiveEligible = missingCount === 0 && (options.access === 'preview' || !publicationBlocked(task.objectiveId, context));
      byMode[modeIndex] = objectiveEligible;
      if (objectiveEligible && !review && !context.introduced.has(task.objectiveId)) newObjectiveIds.add(task.objectiveId);
    }
    // Check every task, even when its objective is blocked or shared with another task.
    const listeningReasons = taskListeningBlockReasons(task, options);
    if (listeningReasons) mediaReasons.push(...listeningReasons);
    const listeningBlocked = listeningReasons !== undefined;
    if (!objectiveEligible || listeningBlocked) allTasksEligible = false;
    else anyTaskEligible = true;
  }
  for(const objectiveId of lesson.requiredIntroducedObjectiveIds??[]) {
    if(context.introduced.has(objectiveId))continue;
    const objective=objectiveById.get(objectiveId);
    if(!objective)throw new RangeError(`Unknown required introduction: ${objectiveId}`);
    missingByIdentity.add(missingPrerequisiteIdentity(objectiveId,objective.modality,'Falta ver el modelo de este objetivo en su lección de enseñanza.',context));
    allTasksEligible=false;
  }
  const reviewBlockedCount = publicationBlockedCount - draftCount;
  const teachingIssues=options.access==='published'?teachingPublicationIssues(lesson.id):[];
  const eligible = allTasksEligible && teachingIssues.length===0;
  const reasons: string[] = [...teachingIssues, ...mediaReasons];
  if (draftCount) reasons.push(options.access === 'preview'
    ? `${draftCount} objetivo(s) siguen en borrador; el acceso de vista previa no afirma revisión editorial.` : 'Publicación bloqueada: hay objetivos que siguen en borrador.');
  if (reviewBlockedCount) reasons.push(options.access === 'preview'
    ? `${reviewBlockedCount} objetivo(s) todavía requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`
    : `Publicación bloqueada: ${reviewBlockedCount} objetivo(s) requieren revisión aprobada del objetivo, sus requisitos y el contenido pertinente.`);
  if (missingByIdentity.size) reasons.push(`${missingByIdentity.size} requisito(s) por objetivo aún no están satisfechos.`);
  if (!eligible && anyTaskEligible) reasons.push('Solo algunas tareas están disponibles; la lección completa no se ofrece hasta satisfacer todos sus requisitos.');
  return {
    eligible,
    missingPrerequisiteIds: [...missingByIdentity],
    newObjectiveIds: eligible ? [...newObjectiveIds] : [],
    reasons: unique(reasons),
  };
}

/** Sugerencia curricular determinista; no muta la sesión ni decide repasos vencidos. */
export function nextLearningStep(session: Session, options: CourseAccess): NextLearningStep {
  return nextLearningStepInContext(session, options, createCourseEvaluationContext(session));
}

export function nextLearningStepInContext(session: Session, options: CourseAccess, context: CourseEvaluationContext): NextLearningStep {
  if (session.phase === 'practice') {
    const active = lessons[session.lessonIndex];
    const result = assessLesson(activeLesson(session), options, context);
    if (options.access === 'published' && !result.eligible) return { lessonId: active.id, reason: 'Acceso publicado bloqueado: esta actividad aún necesita requisitos observados o revisión editorial aprobada. La sesión permanece intacta.', kind: 'blocked' };
    const note = !result.eligible ? ` La vista previa conserva el trabajo activo; faltan ${result.missingPrerequisiteIds.length} requisito(s) o revisión editorial y reanudar no los acredita.` : '';
    return { lessonId: active.id, reason: `Estado de reanudación: conserva la pregunta activa.${note}`, kind: 'resume' };
  }
  if (session.phase === 'intro' && session.started) {
    const active = lessons[session.lessonIndex];
    if (active) {
      const result = assessLesson(activeLesson(session), options, context);
      if (options.access === 'published' && !result.eligible) return { lessonId: active.id, reason: 'Acceso publicado bloqueado: esta actividad aún necesita requisitos observados o revisión editorial aprobada. La sesión permanece intacta.', kind: 'blocked' };
      const note = !result.eligible ? ` La vista previa conserva la introducción elegida; faltan ${result.missingPrerequisiteIds.length} requisito(s) o revisión editorial y volver aquí no los acredita.` : '';
      return { lessonId: active.id, reason: `Estado de reanudación: conserva la introducción seleccionada.${note}`, kind: 'resume' };
    }
  }

  const pendingIds = learningPathLessonIds.filter(id => !session.completed.includes(id));
  if (pendingIds.length === 0) return { lessonId: null, reason: 'Terminaste el recorrido editorial de muestra; esto no acredita dominio.', kind: 'complete' };
  let selected: {lesson:typeof lessons[number];result:LessonEligibilityEvaluation;application:boolean}|undefined;
  const candidates=pendingIds.map((id,order)=>{
    const lesson=lessonById.get(id);
    if(!lesson)throw new RangeError(`Unknown course lesson: ${id}`);
    return {lesson,order,priority:lessonSelectionPriority(lesson,objectiveById)};
  }).sort((a,b)=>compareSelectionPriority(a.priority,b.priority)||a.order-b.order);
  for(const candidate of candidates) {
    const result=assessLesson(candidate.lesson,options,context);
    if(result.eligible){selected={lesson:candidate.lesson,result,application:candidate.priority[0]===0};break;}
  }
  if (selected) {
    const { lesson, result, application } = selected;
    const detail = result.reasons.length ? ` ${result.reasons.join(' ')}` : '';
    return { lessonId: lesson.id, reason: `${lesson.review ? 'Repaso de objetivos ya presentados.' : application?selectionPolicy.applicationReason:'Siguiente contenido disponible según sus requisitos declarados.'}${detail}`, kind: lesson.review ? 'review' : 'learn' };
  }
  const blockedLessonId = pendingIds[0];
  const blockedLesson = lessonById.get(blockedLessonId);
  if (!blockedLesson) throw new RangeError(`Unknown course lesson: ${blockedLessonId}`);
  const result = assessLesson(blockedLesson, options, context);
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
