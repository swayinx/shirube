import batch from './fundamentals-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type {
  Item, Lesson, Objective,
} from './catalog';
type Row = {
  key: string;
  chapter: string;
  kana: Array<[string, string]>;
  teaching: string;
};
const adapted = adaptCourseBatch({ items: batch.items, objectives: batch.objectives, lessons: batch.lessons, units: batch.units, learningPathLessonIds: batch.learningPathLessonIds } as BatchSource, mediaResources, 'fundamentals batch');
export const batchItems: Item[] = adapted.items;
export const batchObjectives: Objective[] = adapted.objectives;
export const batchLessons: Lesson[] = adapted.lessons;
export const batchUnits = adapted.units;
export const batchLearningPathLessonIds: string[] = adapted.learningPathLessonIds;
export const batchRowDefinitions = batch.rows as unknown as Row[];

/** Confirma las ocho filas del lote append-only y sus referencias sin repetir IDs. */
export function validateFundamentalsBatch() {
  const rows = batchRowDefinitions;
  const spellings = rows.flatMap(row => row.kana.map(([form]) => form));
  const itemIds = batchItems.map(item => item.id);
  const lessonIds = batchLessons.map(lesson => lesson.id);
  const unitIds = batchUnits.map(unit => unit.id);
  const objectiveIdsList = batchObjectives.map(objective => objective.id);
  const duplicates = (ids: string[]) => [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  const baseItems = new Set(['kana.a', 'kana.i', 'kana.u', 'kana.e', 'kana.o', 'kana.ka', 'kana.ki', 'kana.ku', 'kana.ke', 'kana.ko']);
  const baseObjectives = new Set([...baseItems].map(id => `obj.${id}.kana-decoding`));
  const itemById = new Set([...baseItems, ...itemIds]);
  const objectiveById = new Set([...baseObjectives, ...objectiveIdsList]);
  const missingGraphRefs = batchObjectives.flatMap(objective => objective.prerequisites
    .filter(requirement => !objectiveById.has(requirement.objectiveId) && !baseObjectives.has(requirement.objectiveId))
    .map(requirement => `${objective.id}->${requirement.objectiveId}`));
  const missingItemRefs = batchItems.flatMap(item => (item.componentIds ?? [])
    .filter(id => !itemById.has(id) && !baseItems.has(id))
    .map(id => `${item.id}->${id}`));
  const malformedLessons = batchLessons.flatMap(lesson => [
    ...lesson.items.filter(item => !itemById.has(item.id)).map(item => `${lesson.id}->item:${item.id}`),
    ...lesson.tasks.filter(task => !itemById.has(task.itemId) || !objectiveById.has(task.objectiveId)).map(task => `${lesson.id}->task:${task.id}`),
  ]);
  return {
    valid: spellings.length === 36 && rows.length === 8 &&
      [itemIds, lessonIds, unitIds, objectiveIdsList].every(ids => duplicates(ids).length === 0) &&
      !missingGraphRefs.length &&
      !missingItemRefs.length && !malformedLessons.length,
    counts: { rows: rows.length, kana: spellings.length, items: batchItems.length, objectives: batchObjectives.length, lessons: batchLessons.length, units: batchUnits.length, teachingPlans: batch.teachingPlanCount },
    duplicateIds: [...duplicates(itemIds), ...duplicates(lessonIds), ...duplicates(unitIds), ...duplicates(objectiveIdsList)],
    missingSources: [],
    missingObjectiveRefs: [],
    missingGraphRefs: [...new Set(missingGraphRefs)],
    missingItemRefs: [...new Set(missingItemRefs)],
    malformedLessons: [...new Set(malformedLessons)],
  };
}
