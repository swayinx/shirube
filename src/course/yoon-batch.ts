import batch from './yoon-batch.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

export function buildYoonBatch(canonicalItems: readonly Item[]) {
  const itemById = new Map(canonicalItems.map(item => [item.id, item]));
  const supportItems = batch.supportItemIds.map(id => {
    const item = itemById.get(id);
    if (!item) throw new RangeError(`Unknown canonical yoon support item: ${id}`);
    return item;
  });
  const adapted = adaptCourseBatch({ items: batch.items, objectives: batch.objectives, lessons: batch.lessons, units: batch.units, learningPathLessonIds: batch.learningPathLessonIds, supportItems } as BatchSource, mediaResources, 'yoon batch');
  return {
    items: adapted.items as Item[], objectives: adapted.objectives as Objective[], lessons: adapted.lessons as Lesson[],
    units: adapted.units, learningPathLessonIds: adapted.learningPathLessonIds,
  };
}
export function validateYoonSource() {
  const forms = batch.rows.flatMap(row => row.forms);
  const tasks = batch.lessons.flatMap(lesson => lesson.tasks);
  const allIds = [batch.items, batch.objectives, batch.lessons, batch.units].map(records => records.map(record => record.id));
  const duplicates = allIds.flatMap(ids => ids.filter((id, index) => ids.indexOf(id) !== index));
  return { valid: batch.status === 'draft' && forms.length === 33 && new Set(forms).size === 33 && duplicates.length === 0,
    counts: { kana: forms.length, items: batch.items.length, objectives: batch.objectives.length, tasks: tasks.length,
      independentReading: tasks.filter(task => task.kind === 'reading' && task.mode === 'independent').length,
      writtenProduction: tasks.filter(task => task.kind === 'writing' && task.mode === 'independent').length,
      shortAnswers: tasks.filter(task => task.kind === 'short-answer').length,
      lessons: batch.lessons.length, units: batch.units.length, teachingPlans: batch.teachingPlanCount },
    duplicateIds: [...new Set(duplicates)] };
}
export const yoonEditorialSource = batch;
