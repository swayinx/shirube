import batch from './n5-nominal-batch.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(batch.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));

export const n5NominalTeachingPlans: TeachingPlan[] = batch.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown N5 nominal batch source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];
