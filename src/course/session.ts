import {
  itemFor,
  lessonFor,
  lessons,
  teachingForLesson,
  type Lesson,
  type Modality,
  type Task,
  type TaskKind
} from './catalog';

export type { Task, TaskKind, Modality, Lesson };

export type LessonPhase = 'teaching' | 'practice' | 'completed';

export interface Attempt {
  id: string;
  taskId: string;
  lessonId: string;
  itemId: string;
  objectiveId: string;
  kind: TaskKind;
  modality: Modality;
  prompt: string;
  answer: string;
  given: string;
  expected: string;
  correct: boolean;
  assisted: boolean;
  correction: boolean;
  exerciseType?: 'P1' | 'P2' | 'P3' | 'P4' | 'P5' | 'P6' | 'HW';
  rating?: 'Again' | 'Hard' | 'Good' | 'Easy';
  at: string;
}

export interface PresentationRecord {
  id: string;
  lessonId: string;
  stepId: string;
  itemId: string;
  at: string;
}

export interface LessonCheckpoint {
  lessonId: string;
  phase: LessonPhase;
  teachingStepIndex: number;
  taskIndex: number;
  pendingTaskIds?: string[];
  requeuedTaskIds?: string[];
  draftAnswer: string;
  updatedAt: string;
}

export interface Session {
  version: number;
  currentLessonId: string;
  phase: LessonPhase;
  teachingStepIndex: number;
  taskIndex: number;
  pendingTaskIds: string[];
  requeuedTaskIds: string[];
  completedLessonIds: string[];
  presentations: PresentationRecord[];
  attempts: Attempt[];
  checkpoints: Record<string, LessonCheckpoint>;
  updatedAt: string;
}

export type ItemMasteryState = 'verified' | 'partial' | 'reinforcing' | 'pending';

export interface LessonMasterySummary {
  verifiedTasksCount: number;
  totalTasksCount: number;
  remainingTasksCount: number;
  reinforcingCount: number;
  itemStates: Record<string, ItemMasteryState>;
}

function defaultPendingForLesson(lessonId: string): string[] {
  const lesson = lessonFor(lessonId) ?? lessons[0];
  return lesson ? lesson.tasks.map((t) => t.id) : [];
}

function buildInitialPresentationsForLesson(lesson: Lesson, now: string): PresentationRecord[] {
  const plan = teachingForLesson(lesson.id);
  if (plan && plan.steps.length > 0) {
    return plan.steps.map((step) => ({
      id: `pres-${lesson.id}-${step.itemId}`,
      lessonId: lesson.id,
      stepId: step.id,
      itemId: step.itemId,
      at: now
    }));
  }
  return lesson.itemIds.map((itemId, idx) => ({
    id: `pres-${lesson.id}-${itemId}`,
    lessonId: lesson.id,
    stepId: `step-${lesson.id}-${idx + 1}`,
    itemId,
    at: now
  }));
}

export function freshSession(now: string = new Date().toISOString()): Session {
  const firstLesson = lessons[0];

  return {
    version: 2,
    currentLessonId: firstLesson.id,
    phase: 'teaching',
    teachingStepIndex: 0,
    taskIndex: 0,
    pendingTaskIds: defaultPendingForLesson(firstLesson.id),
    requeuedTaskIds: [],
    completedLessonIds: [],
    presentations: [],
    attempts: [],
    checkpoints: {},
    updatedAt: now
  };
}

export const createInitialSession = freshSession;

export function independent(attempt: Attempt): boolean {
  return Boolean(attempt.correct && !attempt.assisted && !attempt.correction);
}

export function activeLesson(session: Session): Lesson {
  return lessonFor(session.currentLessonId) ?? lessons[0];
}

export function nextLesson(currentLessonId: string): Lesson | undefined {
  const idx = lessons.findIndex((l) => l.id === currentLessonId);
  if (idx < 0 || idx + 1 >= lessons.length) return undefined;
  return lessons[idx + 1];
}

export function nextTask(session: Session): Task | undefined {
  const lesson = activeLesson(session);
  if (session.phase !== 'practice') return undefined;
  if (Array.isArray(session.pendingTaskIds) && session.pendingTaskIds.length > 0) {
    const headId = session.pendingTaskIds[0];
    const found = lesson.tasks.find((t) => t.id === headId);
    if (found) {
      return found;
    }
  }
  return lesson.tasks[session.taskIndex];
}

export function isTaskInReinforcement(session: Session, taskId: string): boolean {
  return Array.isArray(session.requeuedTaskIds) && session.requeuedTaskIds.includes(taskId);
}

export function lessonMasteryStatus(session: Session, lesson: Lesson): LessonMasterySummary {
  const isCurrent = session.currentLessonId === lesson.id;
  const isCompleted = session.completedLessonIds.includes(lesson.id);
  const totalTasksCount = lesson.tasks.length;

  const pendingSet = new Set<string>(
    isCompleted
      ? []
      : isCurrent && Array.isArray(session.pendingTaskIds)
        ? session.pendingTaskIds
        : lesson.tasks.map((t) => t.id)
  );
  const requeuedSet = new Set<string>(
    isCurrent && Array.isArray(session.requeuedTaskIds) ? session.requeuedTaskIds : []
  );

  let verifiedTasksCount = 0;
  for (const task of lesson.tasks) {
    if (!pendingSet.has(task.id)) {
      verifiedTasksCount += 1;
    }
  }

  const itemStates: Record<string, ItemMasteryState> = {};
  for (const itemId of lesson.itemIds) {
    const tasksForItem = lesson.tasks.filter((t) => t.itemId === itemId);
    if (tasksForItem.length === 0) {
      itemStates[itemId] = isCompleted ? 'verified' : 'pending';
      continue;
    }
    const verifiedForThisItem = tasksForItem.filter((t) => !pendingSet.has(t.id)).length;
    const isReinforcing = tasksForItem.some((t) => requeuedSet.has(t.id));

    if (verifiedForThisItem === tasksForItem.length) {
      itemStates[itemId] = 'verified';
    } else if (isReinforcing) {
      itemStates[itemId] = 'reinforcing';
    } else if (verifiedForThisItem > 0) {
      itemStates[itemId] = 'partial';
    } else {
      itemStates[itemId] = 'pending';
    }
  }

  return {
    verifiedTasksCount,
    totalTasksCount,
    remainingTasksCount: pendingSet.size,
    reinforcingCount: requeuedSet.size,
    itemStates
  };
}

export function expectedAnswer(task: Task): string {
  const item = itemFor(task.itemId);
  if (!item) return '';
  if (task.kind === 'romaji') return item.romaji;
  if (task.kind === 'meaning') return item.meaning ?? item.romaji;
  return item.jp;
}

export function acceptedAnswersFor(task: Task): string[] {
  const item = itemFor(task.itemId);
  const primary = expectedAnswer(task);
  if (!item) return [primary];

  if (task.kind === 'meaning') {
    return Array.from(new Set([primary, ...(item.acceptedMeanings ?? [])]));
  }
  if (task.kind === 'romaji') {
    return Array.from(new Set([primary, item.romaji]));
  }
  return Array.from(new Set([primary, item.jp, item.reading]));
}

function normalizeAnswerText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡!¿?.,;:«»"']/g, '')
    .replace(/\s+/g, ' ');
}

export function evaluateTaskAnswer(
  task: Task,
  rawGiven: string
): {
  correct: boolean;
  expected: string;
  normalizedGiven: string;
} {
  const expected = expectedAnswer(task);
  const normalizedGiven = normalizeAnswerText(rawGiven);
  if (!normalizedGiven) {
    return { correct: false, expected, normalizedGiven };
  }

  const candidates = acceptedAnswersFor(task).map(normalizeAnswerText);
  const correct = candidates.includes(normalizedGiven);
  return { correct, expected, normalizedGiven };
}

export function openLesson(
  session: Session,
  lessonId: string,
  options?: { restart?: boolean; preferredPhase?: LessonPhase; now?: string }
): Session {
  const target = lessonFor(lessonId) ?? lessons[0];
  const now = options?.now ?? new Date().toISOString();
  const existingCheckpoint = options?.restart ? undefined : session.checkpoints[target.id];

  const presentations = [...session.presentations];

  const phase: LessonPhase =
    options?.preferredPhase ?? existingCheckpoint?.phase ?? 'teaching';
  const teachingStepIndex = existingCheckpoint?.teachingStepIndex ?? 0;
  const taskIndex =
    phase === 'practice' && existingCheckpoint
      ? Math.min(existingCheckpoint.taskIndex, Math.max(0, target.tasks.length - 1))
      : 0;

  const pendingTaskIds =
    !options?.restart &&
    existingCheckpoint?.pendingTaskIds &&
    existingCheckpoint.pendingTaskIds.length > 0
      ? existingCheckpoint.pendingTaskIds
      : target.tasks.map((t) => t.id);

  const requeuedTaskIds =
    !options?.restart && existingCheckpoint?.requeuedTaskIds
      ? existingCheckpoint.requeuedTaskIds
      : [];

  return {
    ...session,
    currentLessonId: target.id,
    phase,
    teachingStepIndex,
    taskIndex,
    pendingTaskIds,
    requeuedTaskIds,
    presentations,
    updatedAt: now
  };
}

export function advanceTeaching(
  session: Session,
  now: string = new Date().toISOString()
): Session {
  const lesson = activeLesson(session);
  const plan = teachingForLesson(lesson.id);
  const totalSteps = plan?.steps.length ?? lesson.itemIds.length;
  const nextStepIdx = session.teachingStepIndex + 1;

  const presentations = [...session.presentations];
  const lessonSteps = buildInitialPresentationsForLesson(lesson, now);
  const currentStepRec = lessonSteps[Math.min(session.teachingStepIndex, Math.max(0, lessonSteps.length - 1))];
  if (
    currentStepRec &&
    !presentations.some(
      (p) => p.lessonId === currentStepRec.lessonId && p.itemId === currentStepRec.itemId
    )
  ) {
    presentations.push(currentStepRec);
  }

  const pendingTaskIds =
    Array.isArray(session.pendingTaskIds) && session.pendingTaskIds.length > 0
      ? session.pendingTaskIds
      : lesson.tasks.map((t) => t.id);

  if (nextStepIdx >= totalSteps) {
    return {
      ...session,
      phase: 'practice',
      teachingStepIndex: Math.max(0, totalSteps - 1),
      taskIndex: 0,
      pendingTaskIds,
      presentations,
      checkpoints: {
        ...session.checkpoints,
        [lesson.id]: {
          lessonId: lesson.id,
          phase: 'practice',
          teachingStepIndex: Math.max(0, totalSteps - 1),
          taskIndex: 0,
          pendingTaskIds,
          requeuedTaskIds: session.requeuedTaskIds,
          draftAnswer: '',
          updatedAt: now
        }
      },
      updatedAt: now
    };
  }

  return {
    ...session,
    phase: 'teaching',
    teachingStepIndex: nextStepIdx,
    pendingTaskIds,
    presentations,
    checkpoints: {
      ...session.checkpoints,
      [lesson.id]: {
        lessonId: lesson.id,
        phase: 'teaching',
        teachingStepIndex: nextStepIdx,
        taskIndex: session.taskIndex,
        pendingTaskIds,
        requeuedTaskIds: session.requeuedTaskIds,
        draftAnswer: '',
        updatedAt: now
      }
    },
    updatedAt: now
  };
}

export function beginLessonPractice(
  session: Session,
  now: string = new Date().toISOString()
): Session {
  const lesson = activeLesson(session);
  const plan = teachingForLesson(lesson.id);
  const lessonSteps = buildInitialPresentationsForLesson(lesson, now);
  const presentations = [...session.presentations];
  const firstMissingIdx = lessonSteps.findIndex(
    (rec) => !presentations.some((p) => p.lessonId === rec.lessonId && p.itemId === rec.itemId)
  );

  const pendingTaskIds =
    Array.isArray(session.pendingTaskIds) && session.pendingTaskIds.length > 0
      ? session.pendingTaskIds
      : lesson.tasks.map((t) => t.id);

  if (firstMissingIdx !== -1) {
    return {
      ...session,
      phase: 'teaching',
      teachingStepIndex: firstMissingIdx,
      pendingTaskIds,
      presentations,
      checkpoints: {
        ...session.checkpoints,
        [lesson.id]: {
          lessonId: lesson.id,
          phase: 'teaching',
          teachingStepIndex: firstMissingIdx,
          taskIndex: session.taskIndex,
          pendingTaskIds,
          requeuedTaskIds: session.requeuedTaskIds,
          draftAnswer: '',
          updatedAt: now
        }
      },
      updatedAt: now
    };
  }

  return {
    ...session,
    phase: 'practice',
    teachingStepIndex: Math.max(0, (plan?.steps.length ?? lesson.itemIds.length) - 1),
    taskIndex: 0,
    pendingTaskIds,
    presentations,
    checkpoints: {
      ...session.checkpoints,
      [lesson.id]: {
        lessonId: lesson.id,
        phase: 'practice',
        teachingStepIndex: Math.max(0, (plan?.steps.length ?? lesson.itemIds.length) - 1),
        taskIndex: 0,
        pendingTaskIds,
        requeuedTaskIds: session.requeuedTaskIds,
        draftAnswer: '',
        updatedAt: now
      }
    },
    updatedAt: now
  };
}

export function saveDraftCheckpoint(
  session: Session,
  draftAnswer: string,
  now: string = new Date().toISOString()
): Session {
  const lesson = activeLesson(session);
  return {
    ...session,
    checkpoints: {
      ...session.checkpoints,
      [lesson.id]: {
        lessonId: lesson.id,
        phase: session.phase,
        teachingStepIndex: session.teachingStepIndex,
        taskIndex: session.taskIndex,
        pendingTaskIds: session.pendingTaskIds,
        requeuedTaskIds: session.requeuedTaskIds,
        draftAnswer,
        updatedAt: now
      }
    },
    updatedAt: now
  };
}

export function recordAnswer(
  session: Session,
  rawGiven: string,
  options?: {
    assisted?: boolean;
    correction?: boolean;
    advanceOnAttempt?: boolean;
    recordAttempt?: boolean;
    taskOverride?: Task;
    now?: string;
  }
): {
  session: Session;
  attempt: Attempt;
  completedLesson: boolean;
  requeuedForVerification: boolean;
} {
  const lesson = activeLesson(session);
  const task = options?.taskOverride ?? nextTask(session) ?? lesson.tasks[0];
  const now = options?.now ?? new Date().toISOString();
  const { correct, expected } = evaluateTaskAnswer(task, rawGiven);

  const assisted = Boolean(options?.assisted);
  const correction = Boolean(options?.correction);
  const shouldRecord = options?.recordAttempt ?? true;

  const attempt: Attempt = {
    id: `att-${session.attempts.length + 1}-${Date.now()}`,
    taskId: task.id,
    lessonId: task.lessonId,
    itemId: task.itemId,
    objectiveId: task.objectiveId,
    kind: task.kind,
    modality: task.modality,
    prompt: task.prompt,
    answer: rawGiven.trim(),
    given: rawGiven.trim(),
    expected,
    correct,
    assisted,
    correction,
    at: now
  };

  const attempts = shouldRecord ? [...session.attempts, attempt] : session.attempts;
  const shouldAdvance = options?.advanceOnAttempt ?? correct;

  if (options?.taskOverride || !shouldAdvance) {
    return {
      session: {
        ...session,
        attempts,
        updatedAt: now
      },
      attempt,
      completedLesson: false,
      requeuedForVerification: false
    };
  }

  const currentQueue =
    Array.isArray(session.pendingTaskIds) && session.pendingTaskIds.length > 0
      ? [...session.pendingTaskIds]
      : lesson.tasks.slice(session.taskIndex).map((t) => t.id);

  const headTaskId = currentQueue[0] ?? task.id;
  const restQueue = currentQueue.slice(1);
  const isCleanIndependentMastery = correct && !assisted && !correction;

  let nextPendingQueue: string[];
  let nextRequeuedIds = Array.isArray(session.requeuedTaskIds) ? [...session.requeuedTaskIds] : [];
  let requeuedForVerification = false;

  if (isCleanIndependentMastery) {
    nextPendingQueue = restQueue;
    nextRequeuedIds = nextRequeuedIds.filter((id) => id !== headTaskId);
  } else {
    // Nunca se marca aprendida una tarea si tuvo error, pista o corrección guiada:
    // se reencola tras un espaciado breve para verificar recuerdo independiente real.
    requeuedForVerification = true;
    if (!nextRequeuedIds.includes(headTaskId)) {
      nextRequeuedIds.push(headTaskId);
    }

    if (restQueue.length === 0) {
      // Si era la última tarea pendiente, intercalamos una tarea puente de contraste del mismo bloque
      // antes de volver a evaluar la pieza en refuerzo, evitando repetición inmediata de memoria ecoica.
      const bridgeTask =
        lesson.tasks.find((t) => t.id !== headTaskId && t.itemId !== task.itemId) ??
        lesson.tasks.find((t) => t.id !== headTaskId);
      nextPendingQueue = bridgeTask ? [bridgeTask.id, headTaskId] : [headTaskId];
    } else {
      const insertAt = Math.min(3, restQueue.length);
      nextPendingQueue = [
        ...restQueue.slice(0, insertAt),
        headTaskId,
        ...restQueue.slice(insertAt)
      ];
    }
  }

  const finishedLesson = nextPendingQueue.length === 0;
  const nextPhase: LessonPhase = finishedLesson ? 'completed' : 'practice';
  const verifiedCount = lesson.tasks.filter((t) => !nextPendingQueue.includes(t.id)).length;
  const clampedTaskIndex = Math.min(verifiedCount, Math.max(0, lesson.tasks.length - 1));

  const completedLessonIds = finishedLesson
    ? Array.from(new Set([...session.completedLessonIds, lesson.id]))
    : session.completedLessonIds;

  return {
    session: {
      ...session,
      phase: nextPhase,
      taskIndex: clampedTaskIndex,
      pendingTaskIds: nextPendingQueue,
      requeuedTaskIds: finishedLesson ? [] : nextRequeuedIds,
      completedLessonIds,
      attempts,
      checkpoints: {
        ...session.checkpoints,
        [lesson.id]: {
          lessonId: lesson.id,
          phase: nextPhase,
          teachingStepIndex: session.teachingStepIndex,
          taskIndex: clampedTaskIndex,
          pendingTaskIds: nextPendingQueue,
          requeuedTaskIds: finishedLesson ? [] : nextRequeuedIds,
          draftAnswer: '',
          updatedAt: now
        }
      },
      updatedAt: now
    },
    attempt,
    completedLesson: finishedLesson,
    requeuedForVerification
  };
}

export function decodeSession(raw: unknown): Session {
  const base = freshSession();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const candidate = raw as Partial<Session>;
  const validLesson =
    typeof candidate.currentLessonId === 'string' && lessonFor(candidate.currentLessonId)
      ? lessonFor(candidate.currentLessonId)!
      : lessons[0];

  const phase: LessonPhase =
    candidate.phase === 'teaching' ||
    candidate.phase === 'practice' ||
    candidate.phase === 'completed'
      ? candidate.phase
      : 'teaching';

  const attempts: Attempt[] = Array.isArray(candidate.attempts)
    ? candidate.attempts.filter(
        (a): a is Attempt =>
          Boolean(a && typeof a === 'object' && typeof a.itemId === 'string' && typeof a.taskId === 'string')
      )
    : [];

  const presentations: PresentationRecord[] = Array.isArray(candidate.presentations)
    ? candidate.presentations.filter(
        (p): p is PresentationRecord =>
          Boolean(p && typeof p === 'object' && typeof p.itemId === 'string' && typeof p.lessonId === 'string')
      )
    : base.presentations;

  const completedLessonIds: string[] = Array.isArray(candidate.completedLessonIds)
    ? candidate.completedLessonIds.filter((id): id is string => typeof id === 'string')
    : [];

  const taskIndex = typeof candidate.taskIndex === 'number' && candidate.taskIndex >= 0 ? candidate.taskIndex : 0;
  const fallbackPending =
    phase === 'completed'
      ? []
      : validLesson.tasks.slice(taskIndex).map((t) => t.id);

  const validPendingIds = Array.isArray(candidate.pendingTaskIds)
    ? candidate.pendingTaskIds.filter(
        (id): id is string => typeof id === 'string' && validLesson.tasks.some((t) => t.id === id)
      )
    : [];

  const pendingTaskIds =
    phase === 'completed'
      ? []
      : validPendingIds.length > 0
        ? validPendingIds
        : fallbackPending.length > 0
          ? fallbackPending
          : validLesson.tasks.map((t) => t.id);

  return {
    version: 2,
    currentLessonId: validLesson.id,
    phase,
    teachingStepIndex:
      typeof candidate.teachingStepIndex === 'number' && candidate.teachingStepIndex >= 0
        ? candidate.teachingStepIndex
        : 0,
    taskIndex,
    pendingTaskIds,
    requeuedTaskIds: Array.isArray(candidate.requeuedTaskIds)
      ? candidate.requeuedTaskIds.filter((id): id is string => typeof id === 'string')
      : [],
    completedLessonIds,
    presentations: presentations.length > 0 ? presentations : base.presentations,
    attempts,
    checkpoints:
      candidate.checkpoints && typeof candidate.checkpoints === 'object'
        ? (candidate.checkpoints as Record<string, LessonCheckpoint>)
        : {},
    updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : base.updatedAt
  };
}

export function encodeSession(session: Session): string {
  return JSON.stringify(session);
}
