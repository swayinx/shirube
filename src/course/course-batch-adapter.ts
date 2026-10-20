import type { DidacticUnit, Item, Lesson, Objective, Task } from './catalog';
import type { CourseMedia } from './media';

export type BatchSource = {
  items: Item[];
  supportItems?: Item[];
  objectives: Objective[];
  lessons: Array<Omit<Lesson, 'items'> & { items: string[]; unitId: string; status?: 'draft' }>;
  units: DidacticUnit[];
  learningPathLessonIds: string[];
};

export function adaptCourseBatch(batch: BatchSource, resources: readonly CourseMedia[], label: string) {
  const itemById = new Map([...(batch.supportItems ?? []), ...batch.items].map(item => [item.id, item]));
  const coverFor = (targetId: string) => resources.find(media => media.kind === 'image' && (media.coverFor ?? []).includes(targetId));
  const coverFields = (targetId: string) => {
    const media = coverFor(targetId);
    const art = media?.id.replace(/^cover\.reference\./u, '');
    return media
      ? { coverMediaId: media.id, coverStatus: 'selected-preview' as const, ...(art ? { art } : {}) }
      : { coverStatus: 'pending-selection' as const };
  };
  const items = batch.items;
  const objectives = batch.objectives;
  const lessons: Lesson[] = batch.lessons.map(lesson => ({
    ...lesson,
    items: lesson.items.map(id => {
      const item = itemById.get(id);
      if (!item) throw new RangeError(`Unknown ${label} item: ${id}`);
      return item;
    }),
    tasks: lesson.tasks as Task[],
    ...coverFields(lesson.id),
  }));
  const units: DidacticUnit[] = batch.units.map(unit => {
    const media = coverFor(unit.id);
    return {
      ...unit,
      objectiveIds: objectives.filter(objective => objective.unitId === unit.id).map(objective => objective.id),
      cover: media
        ? { status: 'selected-preview', unique: true, mediaId: media.id, note: 'Asignación de vista previa; pendiente revisión humana.' }
        : { status: 'pending-selection', unique: true, note: 'Portada pendiente de asignación editorial; no usar fallback.' },
    };
  });
  return { items, objectives, lessons, units, learningPathLessonIds: batch.learningPathLessonIds };
}
