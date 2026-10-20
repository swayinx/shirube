import batch from './n5-communication-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

export function buildN5CommunicationBatch(canonicalItems: readonly Item[]) {
  const itemById = new Map(canonicalItems.map(item => [item.id, item]));
  const supportItems = batch.supportItemIds.map(id => {
    const item = itemById.get(id);
    if (!item) throw new RangeError(`Unknown canonical N5 communication support item: ${id}`);
    return item;
  });
  const adapted = adaptCourseBatch({
    items: batch.items,
    objectives: batch.objectives,
    lessons: batch.lessons,
    units: batch.units,
    learningPathLessonIds: batch.learningPathLessonIds,
    supportItems,
  } as BatchSource, mediaResources, 'N5 communication batch');
  return {
    items: adapted.items as Item[], objectives: adapted.objectives as Objective[], lessons: adapted.lessons as Lesson[],
    units: adapted.units, learningPathLessonIds: adapted.learningPathLessonIds,
  };
}

export const n5CommunicationSource = batch;
