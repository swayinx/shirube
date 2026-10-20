import source from './n4-short-forms-batch.json';
import type { DidacticUnit, Item, Lesson, Objective, Task } from './catalog';
import type { TeachingPlan } from './teaching';

export function buildN4ShortFormsBatch(
  _canonicalItems: readonly Item[],
  _canonicalObjectives: readonly Objective[],
) {
  const itemMap = new Map<string, Item>();
  for (const item of source.items) {
    itemMap.set(item.id, {
      id: item.id,
      form: item.form,
      forms: item.forms,
      reading: item.reading,
      meaning: item.meaning,
      context: item.context,
      source: item.source,
      review: item.review as Item['review'],
    });
  }

  const items: Item[] = [...itemMap.values()];
  const objectives: Objective[] = source.objectives.map(objective => ({
    id: objective.id,
    itemId: objective.itemId,
    unitId: objective.unitId,
    modality: objective.modality as Objective['modality'],
    dimension: objective.dimension as Objective['dimension'],
    status: objective.status as Objective['status'],
    prerequisites: objective.prerequisites as Objective['prerequisites'],
    review: objective.review as Objective['review'],
  }));

  const lessons: Lesson[] = source.lessons.map(lesson => ({
    id: lesson.id,
    reference: lesson.reference,
    title: lesson.title,
    description: lesson.description,
    intro: lesson.intro,
    note: lesson.note,
    coverTone: lesson.coverTone as Lesson['coverTone'],
    coverStatus: lesson.coverStatus as Lesson['coverStatus'],
    introducedObjectiveIds: lesson.introducedObjectiveIds,
    items: lesson.itemIds.map(id => {
      const item = itemMap.get(id);
      if (!item) throw new RangeError(`Unknown N4 item in lesson ${lesson.id}: ${id}`);
      return item;
    }),
    tasks: lesson.tasks.map(task => ({
      id: task.id,
      itemId: task.itemId,
      kind: task.kind as Task['kind'],
      mode: task.mode as Task['mode'],
      objectiveId: task.objectiveId,
      responseSpec: task.responseSpec as Task['responseSpec'],
      prompt: task.prompt,
      stimulus: task.stimulus,
      acceptedAnswers: task.acceptedAnswers,
    })),
  }));

  const sourceById = new Map(source.sourceRefs.map(ref => [ref.id, ref]));
  const teachingPlans: TeachingPlan[] = source.teachingPlans.map(plan => ({
    lessonId: plan.lessonId,
    review: plan.review as TeachingPlan['review'],
    sourceRefs: plan.sourceRefs.map(id => {
      const ref = sourceById.get(id);
      if (!ref) throw new RangeError(`Unknown sourceRef in N4 teaching plan: ${id}`);
      return {
        id: ref.id,
        title: ref.title,
        url: ref.url,
        publishedAt: ref.publishedAt ?? undefined,
        accessedAt: ref.accessedAt,
        claims: ref.claims,
      };
    }),
    steps: plan.steps.map(step => ({
      id: step.id,
      kind: step.kind as TeachingPlan['steps'][number]['kind'],
      title: step.title,
      paragraphs: step.paragraphs,
      itemIds: step.itemIds,
      introducedObjectiveIds: step.introducedObjectiveIds,
      examples: step.examples?.map(example => ({
        id: example.id,
        itemId: example.itemId,
        context: example.context,
      })),
    })),
  }));

  const units: DidacticUnit[] = source.units.map(unit => ({
    id: unit.id,
    title: unit.title,
    description: unit.description,
    coverTone: unit.coverTone as DidacticUnit['coverTone'],
    status: unit.status as DidacticUnit['status'],
    editorialIds: unit.editorialIds,
    parts: unit.parts.map(part => ({
      id: part.id,
      editorialId: part.editorialId,
      sourceHref: part.sourceHref,
      scope: part.scope,
      status: part.status as DidacticUnit['parts'][number]['status'],
      lessonIds: part.lessonIds,
    })),
    lessons: unit.lessons,
    objectiveIds: unit.objectiveIds,
    requirements: unit.requirements as DidacticUnit['requirements'],
    cover: unit.cover as DidacticUnit['cover'],
    review: unit.review as DidacticUnit['review'],
  }));

  return {
    items,
    objectives,
    lessons,
    units,
    teachingPlans,
    learningPathLessonIds: source.learningPathLessonIds,
  };
}

export const n4ShortFormsSource = source;
