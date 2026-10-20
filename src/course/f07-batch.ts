import batch from './f07-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

export function buildF07Batch(canonicalItems: readonly Item[]) {
  const itemById = new Map(canonicalItems.map(item => [item.id, item]));
  const supportItems = batch.supportItemIds.map(id => {
    const item = itemById.get(id);
    if (!item) throw new RangeError(`Unknown canonical F.07 support item: ${id}`);
    return item;
  });
  const adapted = adaptCourseBatch({ items: batch.items, objectives: batch.objectives, lessons: batch.lessons, units: batch.units, learningPathLessonIds: batch.learningPathLessonIds, supportItems } as BatchSource, mediaResources, 'F.07 batch');
  return {
    items: adapted.items as Item[], objectives: adapted.objectives as Objective[], lessons: adapted.lessons as Lesson[],
    units: adapted.units, learningPathLessonIds: adapted.learningPathLessonIds,
  };
}
export const f07EditorialSource = batch;
