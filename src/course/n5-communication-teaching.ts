import batch from './n5-communication-batch.teaching.json';
import itemSources from './n5-communication-sources.runtime.json';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

const sourceById = new Map(batch.sourceRefs.map(source => [source.id, source as TeachingSourceRef]));

export const n5CommunicationTeachingPlans: TeachingPlan[] = batch.teachingPlans.map(plan => ({
  ...plan,
  sourceRefs: plan.sourceRefs.map(id => {
    const source = sourceById.get(id);
    if (!source) throw new RangeError(`Unknown N5 communication batch source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];

export const n5CommunicationItemSources = itemSources.itemSources as Record<string, string>;
