import batch from './yoon-batch.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(batch.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));
export const yoonTeachingPlans: TeachingPlan[] = batch.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown yoon batch source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];
