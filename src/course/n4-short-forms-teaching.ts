import source from './n4-short-forms-batch.json';
import type { TeachingPlan } from './teaching';

const sourceById = new Map(source.sourceRefs.map(ref => [ref.id, ref]));

export const n4ShortFormsTeachingPlans: TeachingPlan[] = source.teachingPlans.map(plan => ({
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
