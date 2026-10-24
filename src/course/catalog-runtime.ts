import { catalogIndex, teachingIndex, unitRequirementsIndex } from './course-shards';
import { buildUnitReviews } from './review-catalog';
import { shortAnswerResponseSupported } from './response-contract';
import { textRefForTask } from './texts';
import type { DidacticUnit, EditorialReview, EditorialReviewScope, Item, Lesson, ModalityRequirement, Objective, ResponseSpec, Task } from './catalog';
export type * from './catalog';

type CatalogIndex = {
  schema: 9;
  modalities: Objective['modality'][];
  dimensions: Objective['dimension'][];
  prerequisiteRelations: Objective['prerequisites'][number]['relation'][];
  prerequisiteReasons: string[];
  prerequisiteTemplates: number[][];
  taskTemplates: number[][];
  globalReviewExcludedObjectiveIndices: number[];
  globalReviewObjectiveOrder?: number[];
  items: unknown[][];
  objectives: unknown[][];
  lessons: unknown[][];
  didacticUnits: unknown[][];
  learningPathLessonIds: number[];
  responseSpecs: ResponseSpec[];
  taskKinds: Task['kind'][];
  taskModes: Task['mode'][];
};
const catalog = catalogIndex as unknown as CatalogIndex;
  if (catalog.schema !== 9) throw new TypeError('Unsupported generated catalog index.');
export type DidacticUnitSummary = Omit<DidacticUnit, 'requirements'|'parts'|'cover'|'review'> & {
  parts: Array<Omit<DidacticUnit['parts'][number], 'scope'>>;
  cover: Omit<DidacticUnit['cover'], 'note'>;
  review: Pick<DidacticUnit['review'], 'status'>;
};

const optional = (key: string, value: unknown) => value == null ? {} : { [key]: value };
const itemIds = catalog.items.map(row => row[0] as string);
const objectiveIds = catalog.objectives.map(row => {
  const [id, itemIndex, , , dimensionIndex] = row;
  if (typeof id === 'string') return id;
  if (id !== null) throw new TypeError('Invalid compact objective ID.');
  const itemId = itemIds[itemIndex as number];
  const dimension = catalog.dimensions[dimensionIndex as number];
  if (!itemId || !dimension) throw new RangeError('Cannot reconstruct compact objective ID.');
  return `obj.${itemId}.${dimension}`;
});
const lessonIds = catalog.lessons.map(row => row[0] as string);
const unitIds = catalog.didacticUnits.map(row => row[0] as string);
const itemEntries = catalog.items.map(([id, form, reading, meaning, meanings, forms, type, license, reviewStatus, review, extra]) => ({
  ...(extra === 1 ? { payloadLoading: 'deferred' as const } : extra as object), id, form, reading,
  ...optional('meaning', meaning), ...optional('meanings', meanings), ...optional('forms', forms),
  ...optional('type', type), ...optional('license', license),
  review: review ?? { status: reviewStatus ?? 'draft' },
})) as unknown as Array<Item & { reviewStatus?: 'draft' }>;
const items = itemEntries as Item[];
const reasonFor = (code: number, sourceObjectiveIndex: number, targetItemIndex: number): string => {
  if (code >= 0) {
    const reason = catalog.prerequisiteReasons[code];
    if (typeof reason !== 'string') throw new RangeError(`Unknown prerequisite reason: ${code}`);
    return reason;
  }
  const target = items[targetItemIndex];
  if (!target) throw new RangeError(`Unknown target item for prerequisite reason: ${targetItemIndex}`);
  switch (code) {
    case -1: {
      const sourceIndex = catalog.objectives[sourceObjectiveIndex]?.[1] as number | undefined;
      const sourceItemId = sourceIndex === undefined ? undefined : itemIds[sourceIndex];
      if (!sourceItemId) throw new RangeError(`Unknown source objective for prerequisite reason: ${sourceObjectiveIndex}`);
      return `Recuperar ${sourceItemId} antes de ${target.id}.`;
    }
    case -2: return `Presentar el significado de ${target.form} antes de pedir su forma.`;
    case -3: return `Presentar el significado escrito de ${target.form} antes de recuperar su comprensión auditiva.`;
    case -4: return `Presentar la estructura de ${target.form} antes de recuperar su comprensión auditiva.`;
    default: throw new RangeError(`Unknown prerequisite reason template: ${code}`);
  }
};
const objectiveEntries = catalog.objectives.map((row, objectiveIndex) => {
  const [, itemIndex, unitIndex, modalityIndex, dimensionIndex, status, prerequisites, reviewStatus, review, supportEditorialIds, editorialId, extra] = row;
  return ({
  ...(extra as object), id: objectiveIds[objectiveIndex], itemId: itemIds[itemIndex as number], unitId: unitIds[unitIndex as number],
  modality: catalog.modalities[modalityIndex as number], dimension: catalog.dimensions[dimensionIndex as number], status: status ?? 'draft',
  prerequisites: (prerequisites as unknown[][]).map(([sourceObjectiveIndex, templateIndex]) => {
    const template = catalog.prerequisiteTemplates[templateIndex as number];
    if (!template || template.length !== 3) throw new RangeError(`Unknown prerequisite template for ${objectiveIds[objectiveIndex]}`);
    const [prerequisiteModalityIndex, relationIndex, reasonIndex] = template;
    return {
      objectiveId: objectiveIds[sourceObjectiveIndex as number], modality: catalog.modalities[prerequisiteModalityIndex],
      relation: catalog.prerequisiteRelations[relationIndex], reason: reasonFor(reasonIndex, sourceObjectiveIndex as number, itemIndex as number),
    };
  }),
  review: review ?? { status: reviewStatus ?? 'draft' }, ...optional('supportEditorialIds', supportEditorialIds), ...optional('editorialId', editorialId),
  });
}) as unknown as Array<Objective & { reviewStatus?: 'draft' }>;
const objectives = objectiveEntries as Objective[];
export const objectiveById = new Map(objectives.map(objective => [objective.id, objective]));
export const objectiveIndexById = new Map(objectiveIds.map((id, index) => [id, index]));
const teachingProjection = teachingIndex as unknown as { plans: unknown[][] };
const introducedByLessonIndex = new Map<number, number[]>();
for (const plan of teachingProjection.plans) {
  const [lessonIndex, steps] = plan;
  if (!Number.isInteger(lessonIndex) || !Array.isArray(steps)) throw new TypeError('Invalid generated teaching plan for introduced objectives.');
  const introduced = [...new Set(steps.flatMap(step => Array.isArray(step) && Array.isArray(step[1]) ? step[1] as number[] : []))];
  if (introduced.some(index => !Number.isInteger(index) || !objectiveIds[index])) throw new RangeError(`Invalid introduced objective indices for lesson ${lessonIndex}.`);
  introducedByLessonIndex.set(lessonIndex as number, introduced);
}
const lessonSlots = catalog.lessons.map((row, lessonIndex) => {
  if (row.length === 3) return undefined;
  const [id, reference, title, coverMediaId, , coverTone, taskRuns, itemIndices, payloadLoading, review, unitIndex, status, artAlias, extra, taskOnlyObjectiveIndices] = row;
  const introducedIndices = introducedByLessonIndex.get(lessonIndex) ?? [];
  if (review !== true && !introducedByLessonIndex.has(lessonIndex)) throw new RangeError(`Missing generated teaching plan for lesson ${String(id)}.`);
  const taskObjectiveIds = [...(introducedIndices as number[]), ...((taskOnlyObjectiveIndices ?? []) as number[])].map(index => objectiveIds[index]);
  const derivedTaskItemIds = [...new Set((taskRuns as unknown[][]).map(([objectiveIndexValue]) => {
    const objectiveId = taskObjectiveIds[objectiveIndexValue as number];
    const itemId = objectiveById.get(objectiveId)?.itemId;
    if (!itemId) throw new RangeError(`Cannot derive lesson item from task objective in ${String(id)}.`);
    return itemId;
  }))];
  const lessonItemIds = itemIndices === null
    ? derivedTaskItemIds
    : (itemIndices as number[]).map(index => itemIds[index]);
  const taskIdFor = (encoded: unknown, itemId: string, kindIndex: number, modeIndex: number) => {
    if (typeof encoded !== 'string') throw new TypeError(`Invalid compact task ID in ${String(id)}.`);
    const stem = `${catalog.taskModes[modeIndex]}.${catalog.taskKinds[kindIndex]}.${itemId}`;
    if (encoded === '') return stem;
    if (encoded.startsWith('~c!')) return `content.${itemId}.listening.example.ex.${itemId}.${encoded.slice(3)}`;
    if (encoded.startsWith('~d!')) return `drill.${itemId}.listening.example.ex.${itemId}.${encoded.slice(3)}`;
    if (encoded.startsWith('~c')) return `content.${itemId}.${encoded.slice(2)}`;
    if (encoded.startsWith('~d')) return `drill.${itemId}.${encoded.slice(2)}`;
    return encoded.startsWith('~') ? `${stem}${encoded.slice(1)}` : encoded;
  };
  const resolvedCoverMediaId = coverMediaId == null && (extra as { coverStatus?: string } | null)?.coverStatus === 'selected-preview'
    ? `cover.reference.thematic.${id}` : coverMediaId;
  return ({
    ...(extra as object), id, reference, title, description: '', ...optional('coverMediaId', resolvedCoverMediaId),
    introducedObjectiveIds: (introducedIndices as number[]).map(index => objectiveIds[index]), coverTone,
    tasks: (taskRuns as unknown[][]).flatMap(([objectiveIndexValue, runTasks]) => (runTasks as unknown[][]).map(([taskId, taskTemplateIndex, audioRef, evidenceRevision]) => {
      const template = catalog.taskTemplates[taskTemplateIndex as number];
      if (!template || template.length !== 3) throw new RangeError(`Unknown task template in generated catalog: ${String(id)}`);
      const [kindIndex, modeIndex, responseSpecIndex] = template;
      const objectiveId = taskObjectiveIds[objectiveIndexValue as number];
      const objective = objectiveById.get(objectiveId);
      const itemId = objective?.itemId;
      if (!objectiveId || !itemId || !lessonItemIds.includes(itemId)) throw new RangeError(`Cannot resolve task objective in generated catalog: ${String(id)}/${String(itemId)}`);
      const resolvedTaskId = taskIdFor(taskId, itemId, kindIndex, modeIndex);
      if (evidenceRevision !== undefined && (!Number.isSafeInteger(evidenceRevision) || (evidenceRevision as number) < 1)) {
        throw new TypeError(`Invalid compact evidence revision in generated catalog: ${resolvedTaskId}`);
      }
      return {
        id: resolvedTaskId, itemId, objectiveId,
        kindIndex, modeIndex, responseSpecIndex, ...optional('audioRef', audioRef), payloadLoading: 'deferred' as const,
        ...optional('evidenceRevision', evidenceRevision),
        ...optional('textRef', textRefForTask(resolvedTaskId)),
      };
    })),
    itemIds: lessonItemIds, ...optional('payloadLoading', payloadLoading === 1 ? 'deferred' : payloadLoading), ...optional('review', review),
    ...optional('unitId', unitIndex == null ? undefined : unitIds[unitIndex as number]), ...optional('status', status), ...optional('artAlias', artAlias),
  });
}) as Array<Lesson | undefined>;
const didacticUnits = catalog.didacticUnits.map(([id, title, coverTone, status, rawParts, lessonIndices, cover, review, payloadLoading, supportObjectiveIndices, extra]) => {
  const parts = rawParts as unknown[][];
  const coverData = cover as DidacticUnit['cover'];
  const resolvedCover = coverData.status === 'selected-preview' && coverData.mediaId == null
    ? { ...coverData, mediaId: `cover.reference.thematic.${id}` } : coverData;
  return ({
  ...(extra as object), id, title, description: '', coverTone, status: status ?? 'draft',
  editorialIds: [...new Set(parts.map(part => part[1] as string))],
  parts: parts.map(([partId, editorialId, sourceHref, _scope, partStatus, partLessonIndices, partExtra]) => ({
    ...(partExtra as object), id: partId, editorialId, sourceHref, status: partStatus,
    lessonIds: (partLessonIndices as number[]).map(index => lessonIds[index]),
  })),
  lessons: (lessonIndices as number[]).map(index => lessonIds[index]),
  objectiveIds: objectives.filter(objective => objective.unitId === id).map(objective => objective.id), cover: resolvedCover, review,
  ...optional('payloadLoading', payloadLoading),
  ...optional('supportObjectiveIds', supportObjectiveIndices == null ? undefined : (supportObjectiveIndices as number[]).map(index => objectiveIds[index])),
  });
}) as unknown as DidacticUnitSummary[];
export const itemById = new Map(items.map(item => [item.id, item]));
for (const lesson of lessonSlots) if (lesson) {
  lesson.tasks = (lesson.tasks as Array<Task & { kindIndex: number; modeIndex: number; responseSpecIndex: number }>).map(({ kindIndex, modeIndex, responseSpecIndex, ...task }) => {
    const responseSpec = catalog.responseSpecs[responseSpecIndex];
    const kind = catalog.taskKinds[kindIndex], mode = catalog.taskModes[modeIndex];
    if (!responseSpec || !kind || !mode) throw new RangeError(`Unknown task contract in generated catalog: ${task.id}`);
    return { ...task, kind, mode, responseSpec };
  });
  lesson.items = (lesson as unknown as { itemIds: string[] }).itemIds.map(id => {
    const item = itemById.get(id);
    if (!item) throw new RangeError(`Unknown lesson item in generated catalog: ${id}`);
    return item;
  });
  delete (lesson as unknown as { itemIds?: string[] }).itemIds;
}
const curricularLessons = lessonSlots.filter((lesson): lesson is Lesson => !!lesson && !lesson.review);
const generatedUnitReviews = buildUnitReviews(didacticUnits, curricularLessons, objectives, items);
const excludedGlobalReviewObjectives = catalog.globalReviewExcludedObjectiveIndices;
if (!Array.isArray(excludedGlobalReviewObjectives) || excludedGlobalReviewObjectives.some(index => !Number.isInteger(index) || index < 0 || index >= objectiveIds.length) || new Set(excludedGlobalReviewObjectives).size !== excludedGlobalReviewObjectives.length) throw new RangeError('Invalid objective exclusions for global review bank.');
const excludedGlobalReviewObjectiveIndices = new Set(excludedGlobalReviewObjectives);
const generatedGlobalReview = buildUnitReviews([], curricularLessons, objectives.filter((_, index) => !excludedGlobalReviewObjectiveIndices.has(index)), items).at(-1);
if (!generatedGlobalReview?.reviewBank) throw new RangeError('Generated global review bank is missing.');
if(catalog.globalReviewObjectiveOrder!==undefined) {
  const order=catalog.globalReviewObjectiveOrder;
  const byObjective=new Map(generatedGlobalReview.tasks.map(task=>[task.objectiveId,task]));
  if(!Array.isArray(order)||order.length!==byObjective.size||new Set(order).size!==order.length||order.some(index=>!Number.isInteger(index)||!byObjective.has(objectiveIds[index])))throw new RangeError('Invalid explicit global review objective order.');
  generatedGlobalReview.tasks=order.map(index=>byObjective.get(objectiveIds[index])!);
  generatedGlobalReview.items=[...new Set(generatedGlobalReview.tasks.map(task=>task.itemId))].map(id=>itemById.get(id)!);
}

const unitReviewById = new Map(generatedUnitReviews.filter(lesson => lesson.reviewForUnitId).map(lesson => [lesson.id, lesson]));
const completedLessons = lessonSlots.map((lesson, index) => {
  if (lesson) return lesson;
  const row = catalog.lessons[index];
  const [id, reviewForUnitIndex, reviewBank] = row;
  const generated = reviewBank === true ? generatedGlobalReview : unitReviewById.get(id as string);
  if (!generated || generated.id !== id) throw new RangeError(`Cannot reconstruct compact review slot: ${String(id)}`);
  if (reviewBank === true ? reviewForUnitIndex != null : unitIds[reviewForUnitIndex as number] !== generated.reviewForUnitId) throw new RangeError(`Review slot metadata mismatch: ${String(id)}`);
  return { ...generated, description: '', payloadLoading: 'deferred' as const, tasks: generated.tasks.map(task => ({ ...task, payloadLoading: 'deferred' as const })) };
});
const lessons = completedLessons;
const resolvedLearningPathLessonIds = catalog.learningPathLessonIds.map(index => lessonIds[index]);

export { items };
export const vowels = items.filter(item => ['kana.a', 'kana.i', 'kana.u', 'kana.e', 'kana.o'].includes(item.id));
export const kRow = items.filter(item => ['kana.ka', 'kana.ki', 'kana.ku', 'kana.ke', 'kana.ko'].includes(item.id));
export { objectives };
export { lessons };
export { didacticUnits };
export const learningPathLessonIds: readonly string[] = resolvedLearningPathLessonIds;
export const lessonById = new Map(lessons.map(lesson => [lesson.id, lesson]));
export const lessonIndexById = new Map(lessons.map((lesson, index) => [lesson.id, index]));
export const taskByLessonAndId = new Map(lessons.map(lesson => [lesson.id, new Map(lesson.tasks.map(task => [task.id, task]))]));
export const unitById = new Map(didacticUnits.map(unit => [unit.id, unit]));
export type UnitRuntimeNotes = { coverNote: string; reviewNote: string; partScopes: Record<string, string> };
type UnitRuntimeRecord = { requirements: ModalityRequirement[]; description: string } & UnitRuntimeNotes;
type UnitRuntimeIndex = { units: Record<string, UnitRuntimeRecord>; lessons: Record<string, string> };
const unitRuntime = unitRequirementsIndex as UnitRuntimeIndex;
async function unitRuntimeFor(unitId: string): Promise<UnitRuntimeRecord> {
  const record = unitRuntime.units[unitId];
  if (!record) throw new RangeError(`Unknown didactic unit: ${unitId}`);
  return record;
}
export async function loadUnitRequirements(unitId: string): Promise<ModalityRequirement[]> {
  return (await unitRuntimeFor(unitId)).requirements;
}
export async function loadUnitNotes(unitId: string): Promise<UnitRuntimeNotes> {
  const { coverNote, reviewNote, partScopes } = await unitRuntimeFor(unitId);
  return { coverNote, reviewNote, partScopes };
}
export async function loadCourseDescriptions(): Promise<{ units: Record<string, string>; lessons: Record<string, string> }> {
  const runtime = unitRuntime;
  return { units: Object.fromEntries(Object.entries(runtime.units).map(([id, unit]) => [id, unit.description])), lessons: runtime.lessons };
}
export const catalogVersion = 'shirube-course-demo-v2';
export const reviewLessonIds: readonly string[] = lessons.filter(lesson => lesson.review).map(lesson => lesson.id);

export function itemFor(id: string): Item {
  const item = itemById.get(id);
  if (!item) throw new RangeError(`Unknown course item: ${id}`);
  return item;
}
export function inputModeForResponse(spec: ResponseSpec): 'latin' | 'hiragana' | 'katakana' {
  if (spec.input !== 'keyboard') throw new Error(`Unsupported response input: ${spec.input}`);
  if (spec.system === 'romaji' || spec.system === 'free-text') return 'latin';
  if (spec.system === 'hiragana' || spec.system === 'katakana') return spec.system;
  throw new Error(`Unsupported keyboard response system: ${spec.system}`);
}
export function objectiveForTask(task: Task): Objective {
  const objective = objectiveById.get(task.objectiveId);
  if (!objective) throw new RangeError(`Unknown objective for task: ${task.objectiveId}`);
  return objective;
}
export function validateTaskContract(task: Task): void {
  if (task.payloadLoading === 'deferred') return;
  inputModeForResponse(task.responseSpec);
  if (task.kind === 'short-answer' && (!task.prompt?.trim() || !Array.isArray(task.acceptedAnswers) || !task.acceptedAnswers.length || task.acceptedAnswers.some(answer => typeof answer !== 'string' || !answer.trim()))) throw new TypeError(`Short answer requires a prompt and declared answers: ${task.id}`);
  if (task.kind === 'open-response' && (!task.prompt?.trim() || !task.stimulus?.trim() || !task.rubricRef?.trim() || !task.modelAnswer?.trim() || !Array.isArray(task.selfCheckCriteria) || !task.selfCheckCriteria.length || task.selfCheckCriteria.some(value => typeof value !== 'string' || !value.trim()) || task.acceptedAnswers !== undefined || task.responseSpec.input !== 'keyboard' || task.responseSpec.language !== 'ja' || task.responseSpec.system !== 'free-text')) throw new TypeError(`Open response requires a prompt, stimulus, rubric, model answer, self-check criteria, and Japanese keyboard free text: ${task.id}`);
  const objective = objectiveForTask(task);
  if (task.audioRef && objective.dimension !== 'listening-comprehension') throw new TypeError(`Audio references require a listening objective: ${task.id}`);
  const compatible = objective.itemId === task.itemId && (
    task.kind === 'reading'
      ? objective.dimension === 'kana-decoding' && objective.modality === 'reading' && task.responseSpec.language === 'ja' && task.responseSpec.system === 'romaji'
      : task.kind === 'writing'
        ? objective.dimension === 'written-form-production' && objective.modality === 'written-production' && task.responseSpec.language === 'ja' && ['hiragana', 'katakana'].includes(task.responseSpec.system)
        : task.kind === 'meaning'
          ? objective.dimension === 'lexical-meaning-retrieval' && objective.modality === 'reading' && task.responseSpec.language === 'es' && task.responseSpec.system === 'free-text'
          : task.kind === 'short-answer'
            ? objective.dimension === 'listening-comprehension' && objective.modality === 'listening'
              ? task.responseSpec.language === 'es' && task.responseSpec.system === 'free-text' && task.responseSpec.input === 'keyboard' && (!!task.audioRef?.trim() || !!task.textRef?.trim()) && !!task.prompt && Array.isArray(task.acceptedAnswers) && task.acceptedAnswers.length > 0
              : (objective.dimension === 'kana-structure-retrieval' && objective.modality === 'reading' || objective.dimension === 'written-structure-retrieval' && objective.modality === 'written-production') && shortAnswerResponseSupported(task.responseSpec, objective.dimension === 'written-structure-retrieval') && !!task.prompt && Array.isArray(task.acceptedAnswers) && task.acceptedAnswers.length > 0
            : task.kind === 'open-response' && (objective.dimension === 'inferential-comprehension' && objective.modality === 'reading' || objective.dimension === 'register-production' && objective.modality === 'written-production'));
  if (!compatible) throw new TypeError(`Task response/objective mismatch: ${task.id}`);
}

const reviewScopes: EditorialReviewScope[] = ['objective', 'prerequisites', 'form', 'reading', 'meaning', 'structure', 'source'];
export function isValidEditorialReview(value: unknown): value is EditorialReview {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const review = value as Record<string, unknown>;
  if (review.status === 'draft') return typeof review.note === 'string' && !!review.note.trim();
  if (review.status !== 'approved' || typeof review.reviewer !== 'string' || !review.reviewer.trim() || typeof review.reviewedAt !== 'string' ||
      !Number.isFinite(Date.parse(review.reviewedAt)) || new Date(review.reviewedAt).toISOString() !== review.reviewedAt || !Array.isArray(review.scope) ||
      review.scope.length === 0 || !review.scope.every(scope => typeof scope === 'string' && reviewScopes.includes(scope as EditorialReviewScope))) return false;
  return new Set(review.scope).size === review.scope.length;
}
const approvedFor = (review: unknown, required: EditorialReviewScope[]) => isValidEditorialReview(review) && review.status === 'approved' && required.every(scope => review.scope.includes(scope));
export function objectivePublicationIssues(objective: Objective): string[] {
  const item = itemById.get(objective.itemId);
  if (!item) return ['missing-content'];
  const contentScope: EditorialReviewScope = objective.dimension === 'kana-decoding' || objective.dimension === 'inferential-comprehension' ? 'reading'
    : objective.dimension === 'written-form-production' ? 'form' : objective.dimension === 'kana-structure-retrieval' || objective.dimension === 'written-structure-retrieval' ? 'structure' : 'meaning';
  return [
    objective.status !== 'published' ? 'objective-unpublished' : '',
    !approvedFor(objective.review, ['objective', 'prerequisites']) ? 'objective-review-incomplete' : '',
    !approvedFor(item.review, [contentScope, 'source']) ? 'content-review-incomplete' : '',
  ].filter(Boolean);
}
