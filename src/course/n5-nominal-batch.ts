import batch from './n5-nominal-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

export function buildN5NominalBatch() {
  const adapted = adaptCourseBatch({ items: batch.items, objectives: batch.objectives, lessons: batch.lessons, units: batch.units, learningPathLessonIds: batch.learningPathLessonIds } as BatchSource, mediaResources, 'N5 nominal batch');
  return {
    items: adapted.items as Item[], objectives: adapted.objectives as Objective[], lessons: adapted.lessons as Lesson[],
    units: adapted.units, learningPathLessonIds: adapted.learningPathLessonIds,
  };
}

export const n5NominalSource = batch;
