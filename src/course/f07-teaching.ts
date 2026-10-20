import batch from './f07-batch.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(batch.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));
export const f07TeachingPlans: TeachingPlan[] = batch.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs?.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown F.07 batch source: ${id}`);
    return source;
  }) ?? [],
})) as TeachingPlan[];
