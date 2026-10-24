import { projectMemory, type MemoryProjection } from './memory-scheduler';
import reviewPolicy from './review-policy.json';
import { createCourseEvaluationContext, eligibilityForTaskInContext, type CourseAccess, type MissingPrerequisite } from './eligibility';
import { didacticUnits, items, learningPathLessonIds, lessonById, lessonIndexById, lessons, objectiveById, objectives, unitById, type Objective, type Task } from './catalog-runtime';
import { buildUnitReviews } from './review-catalog';
import { type Attempt, type Session } from './session';

export type ReviewTaskStatus = {
  taskId: string;
  objectiveId: string;
  kind: Task['kind'];
  modality: Objective['modality'];
  dimension: Objective['dimension'];
  reason: string;
  missingPrerequisites: MissingPrerequisite[];
  lastExposureAt?: string;
  lastAttemptAt?: string;
  lastIndependentRecallAt?: string;
  lastAttempt?: {
    at: string;
    outcome: Attempt['outcome'];
    assisted: boolean;
    correction: boolean;
    independent: boolean;
  };
  pendingFailure?: {
    at: string;
    outcome: 'wrong'|'omitted';
    assisted: boolean;
    correction: boolean;
  };
  /** Observed failure date or computed scheduler deadline, distinguished by dueSource. */
  dueAt?: string;
  dueSource?: 'observed-failure'|'scheduler';
  memory?: Pick<MemoryProjection['cards'][string],'dueAt'|'lastReviewAt'|'reviewCount'>;
  clockAnomaly?: boolean;
};

export type ReviewGroup = {
  unitId?: string;
  lessonId: string;
  taskIds: string[];
  objectiveIds: string[];
  reasons: string[];
  tasks: ReviewTaskStatus[];
};

export type ReviewOverview = {
  policyVersion: string;
  memoryPolicyVersion: string;
  dailyQueue: ReviewGroup[];
  due: ReviewGroup[];
  available: ReviewGroup[];
  blocked: ReviewGroup[];
  mixedDue?: ReviewGroup;
  mixedAvailable?: ReviewGroup;
};

type Bucket = keyof Pick<ReviewOverview, 'due' | 'available' | 'blocked'>;
const isGlobalReviewBank = (lesson: typeof lessons[number]) => 'reviewBank' in lesson && lesson.reviewBank === true;

const dueOutcomes = new Set<Attempt['outcome']>(reviewPolicy.dueOutcomes as Attempt['outcome'][]);
const baseLessons = lessons.filter(lesson => !lesson.reviewForUnitId && !isGlobalReviewBank(lesson));
const catalogReviewById = new Map(lessons.filter(lesson => lesson.reviewForUnitId || isGlobalReviewBank(lesson)).map(lesson => [lesson.id, lesson]));
const reviewLessons = buildUnitReviews(didacticUnits, baseLessons, objectives, items)
  .map(generated => catalogReviewById.get(generated.id) ?? generated);
const courseLessons = [...baseLessons, ...reviewLessons];
const groupTasks = new Map<string, Array<{ lessonId: string; unitId: string; task: Task }>>();
let globalBank: { lessonId: string; tasks: Task[] } | undefined;
for (const lesson of courseLessons) for (const task of lesson.tasks) {
  if (!lesson.review) continue;
  if (isGlobalReviewBank(lesson)) {
    globalBank = { lessonId: lesson.id, tasks: lesson.tasks };
    continue;
  }
  if (!lesson.reviewForUnitId) continue;
  const entries = groupTasks.get(lesson.reviewForUnitId) ?? [];
  entries.push({ lessonId: lesson.id, unitId: lesson.reviewForUnitId ?? '', task });
  groupTasks.set(lesson.reviewForUnitId, entries);
}

function validateNow(now: string | Date): { at: string; ms: number } {
  const date = now instanceof Date ? now : new Date(now);
  const ms = date.getTime();
  if (!Number.isFinite(ms)) throw new TypeError('Invalid review clock');
  return { at: date.toISOString(), ms };
}

const reviewLessonById = new Map(courseLessons.map(lesson => [lesson.id, lesson]));
function allReviewLessons() {
  return [...groupTasks.entries()].flatMap(([unitId, entries]) => entries.map(entry => ({ ...entry, lesson: reviewLessonById.get(entry.lessonId), unitId })));
}

// Structural catalog indexes live for this loaded course version; mutable editorial facts remain per query.
const tasksByObjective = new Map<string, { lessonId: string; unitId: string; task: Task }>();
  for (const entry of allReviewLessons()) {
    if (!entry.lesson || !entry.unitId) continue;
    // Un objetivo tiene un solo banco editorial. No duplicar su estado entre listas.
    if (!tasksByObjective.has(entry.task.objectiveId)) {
      tasksByObjective.set(entry.task.objectiveId, { lessonId: entry.lessonId, unitId: entry.unitId, task: entry.task });
    }
  }
  const globalTasksByObjective = new Map((globalBank?.tasks ?? []).map(task => [task.objectiveId, task]));

const curriculumOrder = new Map<string, number>();
for (const [order, lessonId] of learningPathLessonIds.entries()) {
  for (const objectiveId of lessonById.get(lessonId)?.introducedObjectiveIds ?? []) if (!curriculumOrder.has(objectiveId)) curriculumOrder.set(objectiveId, order);
}

/** Lista repasos por tarea sin modificar sesión, intentos, presentaciones ni fechas. */
export function reviewOverview(
  session: Session,
  options: CourseAccess & { now: string | Date; unitId?: string },
): ReviewOverview {
  const now = validateNow(options.now);
  if (options.unitId && !unitById.has(options.unitId)) throw new RangeError(`Unknown course unit: ${options.unitId}`);

  const evaluation = createCourseEvaluationContext(session, 'reviews');
  const facts = evaluation.facts;
  const memory=projectMemory(evaluation.memoryEvents??[]);
  const lastIndependentByObjective = new Map<string, string>();
  const lastExposureByObjective = new Map<string, string>();
  for (const fact of facts.independentRecall) {
    lastIndependentByObjective.set(fact.objectiveId, fact.at);
  }
  for (const fact of facts.introduced) {
    if (fact.at) lastExposureByObjective.set(fact.objectiveId, fact.at);
  }


  const observedByObjective = evaluation.reviewAttemptsByObjective;
  if (!observedByObjective) throw new TypeError('Review evaluation context is missing its attempt index.');

  const buckets: Record<Bucket, Map<string, { unitId: string; lessonId: string; tasks: ReviewTaskStatus[] }>> = {
    due: new Map(), available: new Map(), blocked: new Map(),
  };
  const mixedBuckets: Record<'due'|'available', ReviewTaskStatus[]> = { due: [], available: [] };
  for (const [objectiveId, target] of tasksByObjective) {
    if(options.unitId&&target.unitId!==options.unitId)continue;
    const objective = objectiveById.get(objectiveId);
    if (!objective) continue;
    const attempts = observedByObjective.get(objectiveId) ?? [];
    const latestExposure = lastExposureByObjective.get(objectiveId);
    const lastAttemptAt = attempts.at(-1)?.attempt.at;
    const latestIndependentIndex = attempts.reduce((latest, entry) =>
      entry.independentSuccess ? entry.index : latest, -1);
    const unresolvedFailures = attempts.filter(entry => entry.index > latestIndependentIndex && dueOutcomes.has(entry.outcome));
    const failure = unresolvedFailures.at(-1);
    const lastIndependentRecallAt = lastIndependentByObjective.get(objectiveId);

      const { lessonId, task } = target;
      const result = eligibilityForTaskInContext(task, options, evaluation);
      let bucket: Bucket;
      let reason: string;
      let dueAt: string | undefined;
      let dueSource: ReviewTaskStatus['dueSource'];
      const scheduled=memory.cards[objectiveId];
      let clockAnomaly = false;
      if (!result.eligible) {
        bucket = 'blocked';
        reason = [...result.reasons, ...result.missingPrerequisites.map(missing => missing.reason)].join(' ')
          || 'Faltan requisitos observados o revisión editorial para esta tarea.';
      } else if (failure) {
        bucket = 'due';
        dueAt = failure.attempt.at;
        dueSource='observed-failure';
        clockAnomaly = Date.parse(dueAt) > now.ms;
        reason = `Hay una respuesta ${failure.outcome === 'omitted' ? 'omitida' : 'incorrecta'} sin una recuperación independiente posterior para este objetivo.`;
        if (clockAnomaly) reason += ' El timestamp observado queda después del reloj consultado; se conserva el evento sin calcular otro vencimiento.';
      } else if(scheduled&&Date.parse(scheduled.dueAt)<=now.ms) {
        bucket='due';
        dueAt=scheduled.dueAt;
        dueSource='scheduler';
        reason='Repaso programado a partir de tus recuperaciones independientes y sus fechas.';
      } else {
        bucket = 'available';
        const wasIndependent = attempts.some(entry => entry.independentSuccess);
        reason = scheduled ? 'Tiene un próximo repaso programado; también puedes practicarlo voluntariamente.' : wasIndependent
          ? 'Hay recuperación independiente observada; queda disponible como práctica voluntaria sin atribuir dominio.'
          : 'Objetivo presentado y elegible para práctica voluntaria; no tiene fecha de vencimiento asignada.';
      }
      if(scheduled&&Date.parse(scheduled.lastReviewAt)>now.ms) {
        clockAnomaly=true;
        reason+=' La fecha de un intento queda después del reloj consultado; se conserva sin inventar otra fecha.';
      }
      const entry: ReviewTaskStatus = {
        taskId: task.id,
        objectiveId,
        kind: task.kind,
        modality: objective.modality,
        dimension: objective.dimension,
        reason,
        missingPrerequisites: result.missingPrerequisites,
        ...(latestExposure ? { lastExposureAt: latestExposure } : {}),
        ...(lastAttemptAt ? { lastAttemptAt } : {}),
        ...(lastIndependentRecallAt ? { lastIndependentRecallAt } : {}),
        ...(attempts.length ? { lastAttempt: {
          at: attempts.at(-1)!.attempt.at,
          outcome: attempts.at(-1)!.outcome,
          assisted: attempts.at(-1)!.attempt.assisted,
          correction: attempts.at(-1)!.attempt.correction,
          independent: attempts.at(-1)!.independentSuccess,
        } } : {}),
        ...(failure ? { pendingFailure: {
          at: failure.attempt.at,
          outcome: failure.outcome as 'wrong'|'omitted',
          assisted: failure.attempt.assisted,
          correction: failure.attempt.correction,
        } } : {}),
        ...(dueAt ? { dueAt, dueSource } : {}),
        ...(scheduled?{memory:{dueAt:scheduled.dueAt,lastReviewAt:scheduled.lastReviewAt,reviewCount:scheduled.reviewCount}}:{}),
        ...(clockAnomaly ? { clockAnomaly: true } : {}),
      };
      const groupKey = `${objective.unitId}\u0000${lessonId}`;
      const group = buckets[bucket].get(groupKey) ?? { unitId: objective.unitId, lessonId, tasks: [] };
      group.tasks.push(entry);
      buckets[bucket].set(groupKey, group);
      const mixedTask = globalTasksByObjective.get(objectiveId);
      if (mixedTask && bucket !== 'blocked') {
        mixedBuckets[bucket].push({ ...entry, taskId: mixedTask.id });
      }
  }

  const toGroups = (bucket: Map<string, { unitId: string; lessonId: string; tasks: ReviewTaskStatus[] }>): ReviewGroup[] =>
    [...bucket.values()].map(group => ({
      unitId: group.unitId,
      lessonId: group.lessonId,
      taskIds: group.tasks.map(task => task.taskId),
      objectiveIds: group.tasks.map(task => task.objectiveId),
      reasons: [...new Set(group.tasks.map(task => task.reason))],
      tasks: group.tasks,
    }));

  const mixedGroup = (tasks: ReviewTaskStatus[]): ReviewGroup | undefined => {
    if (!tasks.length || !globalBank) return undefined;
    return {
      lessonId: globalBank.lessonId,
      taskIds: tasks.map(task => task.taskId),
      objectiveIds: tasks.map(task => task.objectiveId),
      reasons: [...new Set(tasks.map(task => task.reason))],
      tasks,
    };
  };
  const mixedDue = mixedGroup(mixedBuckets.due);
  const mixedAvailable = mixedGroup(mixedBuckets.available);
  const dueGroups = toGroups(buckets.due), availableGroups = toGroups(buckets.available);
  const dailyLimit = Number((reviewPolicy as typeof reviewPolicy & { dailyQueueLimit?: number }).dailyQueueLimit);
  if (!Number.isSafeInteger(dailyLimit) || dailyLimit < 1) throw new TypeError('Daily review queue limit is invalid.');
  const dailyCandidates = [
    ...dueGroups.flatMap(group => group.tasks.map(task => ({ group, task, priority: 0 }))),
    ...availableGroups.flatMap(group => group.tasks.filter(task=>!task.memory).map(task => ({ group, task, priority: 1 }))),
  ].sort((a, b) => a.priority - b.priority ||
    (a.priority === 0 ? Date.parse(a.task.dueAt ?? '') - Date.parse(b.task.dueAt ?? '') : 0) ||
    (curriculumOrder.get(a.task.objectiveId) ?? Number.MAX_SAFE_INTEGER) - (curriculumOrder.get(b.task.objectiveId) ?? Number.MAX_SAFE_INTEGER) ||
    (lessonIndexById.get(a.group.lessonId) ?? Number.MAX_SAFE_INTEGER) - (lessonIndexById.get(b.group.lessonId) ?? Number.MAX_SAFE_INTEGER));
  const dailyQueue: ReviewGroup[] = [];
  for (const { group, task } of dailyCandidates.slice(0, dailyLimit)) {
    let selected = dailyQueue.at(-1);
    if (!selected || selected.lessonId !== group.lessonId || selected.unitId !== group.unitId) {
      selected = { ...group, taskIds: [], objectiveIds: [], reasons: [], tasks: [] };
      dailyQueue.push(selected);
    }
    selected.taskIds.push(task.taskId);
    selected.objectiveIds.push(task.objectiveId);
    selected.tasks.push(task);
    if (!selected.reasons.includes(task.reason)) selected.reasons.push(task.reason);
  }
  return {
    policyVersion: reviewPolicy.policyVersion,
    memoryPolicyVersion: memory.policyVersion,
    dailyQueue,
    due: dueGroups,
    available: availableGroups,
    blocked: toGroups(buckets.blocked),
    ...(mixedDue ? { mixedDue } : {}),
    ...(mixedAvailable ? { mixedAvailable } : {}),
  };
}
