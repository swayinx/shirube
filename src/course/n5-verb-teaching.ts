import draft from './n5-verb-bridge-batch.json';
import type { TeachingPlan } from './teaching';

export const n5VerbTeachingPlans = draft.teachingPlans.map(plan => ({
  ...plan,
  steps: plan.steps.map(step => ({ ...step, kind: step.kind === 'guided-practice' ? 'application' as const : step.kind })),
  sourceRefs: plan.sourceRefs.map(id => {
    const source = draft.sourceRefs.find(candidate => candidate.id === id);
    if (!source) throw new RangeError(`Unknown N5.07 source: ${id}`);
    return source;
  }),
})) as TeachingPlan[];
