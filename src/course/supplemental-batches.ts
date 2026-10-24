import registry from './supplemental-batches.json';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import { mediaResources } from './media';
import type { Item } from './catalog';
import type { TeachingPlan, TeachingSourceRef } from './teaching';

type Source = BatchSource & {
  supportItemIds: string[];
  sourceRefs: TeachingSourceRef[];
  teachingPlans: Array<Omit<TeachingPlan, 'sourceRefs'> & { sourceRefs?: string[] }>;
};
// Only source tooling imports this module; the application consumes generated shards/payloads.
const files = import.meta.glob<Source>('./*-batch.json', { eager: true, import: 'default' });
if (registry.schema !== 1 || new Set(registry.sources).size !== registry.sources.length) throw new Error('Invalid supplemental batch registry.');
const sources = registry.sources.map(path => {
  const source = files[`./${path}`];
  if (!source) throw new Error(`Missing supplemental batch: ${path}`);
  return source;
});

export function buildSupplementalBatches(canonicalItems: readonly Item[]) {
  const itemById = new Map([...canonicalItems, ...sources.flatMap(source => source.items)].map(item => [item.id, item]));
  const batches = sources.map((source, index) => adaptCourseBatch({
    ...source,
    supportItems: source.supportItemIds.map(id => {
      const item = itemById.get(id);
      if (!item) throw new Error(`Missing supplemental support item: ${id}`);
      return item;
    }),
  }, mediaResources, registry.sources[index]));
  return {
    items: batches.flatMap(batch => batch.items), objectives: batches.flatMap(batch => batch.objectives),
    lessons: batches.flatMap(batch => batch.lessons), units: batches.flatMap(batch => batch.units),
    learningPathLessonIds: batches.flatMap(batch => batch.learningPathLessonIds),
  };
}

export const supplementalTeachingPlans: TeachingPlan[] = sources.flatMap(source => {
  const refs = new Map(source.sourceRefs.map(ref => [ref.id, ref]));
  return source.teachingPlans.map(plan => ({ ...plan, sourceRefs: (plan.sourceRefs ?? []).map(id => {
    const ref = refs.get(id);
    if (!ref) throw new Error(`Missing supplemental teaching source: ${id}`);
    return ref;
  }) }));
});
