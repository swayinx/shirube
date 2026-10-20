import source from './f12-particles-batch.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';
const sourceById = new Map(source.sourceRefs.map(ref => [ref.id, ref as TeachingSourceRef]));
export const f12TeachingPlans: TeachingPlan[] = source.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const ref = sourceById.get(id);
    if (!ref) throw new RangeError(`Unknown F.12 teaching source: ${id}`);
    return ref;
  }),
})) as TeachingPlan[];
export const f12TeachingSource = source;
