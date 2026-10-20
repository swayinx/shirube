import batch from './fundamentals-batch.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(batch.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));

/** Cuerpos de los planes curriculares, importados solo por el módulo de enseñanza. */
export const batchTeachingPlans: TeachingPlan[] = batch.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown fundamentals batch source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];
