import type { Item, Objective, Task } from './catalog';
import type { TeachingPlan } from './teaching';
import generatedIndex from './lesson-payloads/index.json';

export type LessonPayload = {
  schema: 1;
  lessonId: string;
  review?: true;
  lessonContent: { intro?: string; note: string };
  items: Item[];
  tasks: Task[];
  objectives: Objective[];
  teachingPlan?: TeachingPlan;
};

export type LessonPayloadIndex = {
  schema: 1;
  lessonIds: string[];
  payloads: Record<string, { path: string; sha256: string; loadStrategy?: 'unit-by-objective' }>;
};

/** Convierte una referencia ausente en fallo explícito para consumidores de UI. */
export function requireLessonPayload(payload: LessonPayload | undefined, lessonId: string): LessonPayload {
  if (!payload) throw new RangeError(`Missing lesson payload: ${lessonId}`);
  return payload;
}

const payloadIndex = generatedIndex as LessonPayloadIndex;
const modules = import.meta.glob<{ default: LessonPayload }>(['./lesson-payloads/*.json', '!./lesson-payloads/index.json', '!./lesson-payloads/catalog-index.json', '!./lesson-payloads/unit-requirements.json', '!./lesson-payloads/review.all-introduced.json']);
const loaded = new Map<string, Promise<LessonPayload>>();

/** Load and verify only the selected lesson; metadata and catalog order stay eager. */
export function loadLessonPayload(lessonId: string): Promise<LessonPayload | undefined> {
  const cached = loaded.get(lessonId);
  if (cached) return cached;
  const entry = payloadIndex.payloads[lessonId];
  if (!entry) return Promise.resolve(undefined);
  if(entry.loadStrategy==='unit-by-objective')return Promise.reject(new RangeError('Mixed reviews load the selected objective unit payload.'));
  const pending = (async () => {
    const load = modules[entry.path];
    if (!load) throw new RangeError(`Missing lesson payload module: ${lessonId}`);
    const { default: payload } = await load();
    const bytes = new TextEncoder().encode(`${JSON.stringify(payload, null, 2)}\n`);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const actual = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
    if (actual !== entry.sha256 || payload.lessonId !== lessonId || payload.schema !== 1) throw new TypeError(`Lesson payload integrity failure: ${lessonId}`);
    return payload;
  })();
  loaded.set(lessonId, pending);
  pending.catch(() => loaded.delete(lessonId));
  return pending;
}

/** Recupera contenido por identidad curricular, manteniendo el ID de tarea de la cola activa. */
export function taskFromLessonPayload(payload: LessonPayload, requested: Task): Task {
  const globalReview = requested.mode === 'review' && requested.id === `review.all.${requested.objectiveId}`;
  const task = payload.tasks.find(candidate => candidate.id === requested.id)
    ?? (globalReview ? payload.tasks.find(candidate => candidate.itemId === requested.itemId && candidate.objectiveId === requested.objectiveId
      && candidate.kind === requested.kind && candidate.mode === 'review') : undefined);
  if (!task || (!globalReview && task.id !== requested.id) || task.itemId !== requested.itemId || task.objectiveId !== requested.objectiveId
    || task.kind !== requested.kind || (requested.audioRef !== undefined && task.audioRef !== requested.audioRef)
    || (requested.textRef !== undefined && task.textRef !== requested.textRef)
    || (requested.evidenceRevision ?? 1) !== (task.evidenceRevision ?? 1)) throw new TypeError(`Lesson payload task identity failure: ${requested.id}`);
  return { ...requested, prompt: task.prompt, stimulus: task.stimulus, acceptedAnswers: task.acceptedAnswers,
    rubricRef: task.rubricRef, modelAnswer: task.modelAnswer, selfCheckCriteria: task.selfCheckCriteria,
    audioRef: requested.audioRef ?? task.audioRef, textRef: requested.textRef ?? task.textRef,
    ...(requested.evidenceRevision === undefined && task.evidenceRevision !== undefined ? { evidenceRevision: task.evidenceRevision } : {}) };
}
