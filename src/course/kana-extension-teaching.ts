import extension from './kana-extension.teaching.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(extension.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));

/** Los planes de la extensión viven fuera del bundle base de enseñanza. */
export const kanaExtensionTeachingPlans: TeachingPlan[] = extension.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown kana extension source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];
