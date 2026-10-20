import batch from './f12-particles-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

export function buildF12Batch(canonicalItems: readonly Item[]) {
  const itemById = new Map(canonicalItems.map(item => [item.id, item]));
  const supportItems = batch.supportItemIds.map(id => {
    const item = itemById.get(id);
    if (!item) throw new RangeError(`Unknown canonical F.12 support item: ${id}`);
    return item;
  });
  const objectives = batch.objectives.map(objective => ({ ...objective, prerequisites: objective.prerequisites.map(objectiveId => ({ objectiveId, modality: 'reading' as const, relation: 'independent-recall' as const, reason: 'La frase contiene este kana y requiere recuperación independiente previa; no acredita comprensión léxica.' })) }));
  const adapted = adaptCourseBatch({ items: batch.items, objectives, lessons: batch.lessons, units: batch.units, learningPathLessonIds: batch.learningPathLessonIds, supportItems } as unknown as BatchSource, mediaResources, 'F.12 batch');
  return { items: adapted.items as Item[], objectives: adapted.objectives as Objective[], lessons: adapted.lessons as Lesson[], units: adapted.units, learningPathLessonIds: adapted.learningPathLessonIds };
}
export const f12EditorialSource = batch;
