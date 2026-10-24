import { expect, it } from 'vitest';
import { versionTeachingPlans } from '../scripts/lib/content-teaching-revisions.mjs';

const artifact = (ids = [], aliases = []) => ({ items: [{ id: 'item', form: '形', reading: 'かたち' }], teachingPlans: [{ lessonId: 'lesson', steps: [{ id: 'step', kind: 'model', title: 'Modelo', paragraphs: ['Explicación'], itemIds: ['item'], introducedObjectiveIds: ids, ...(aliases.length ? { legacyStepIds: aliases } : {}) }] }] });
it('freezes the earliest legacy coverage through successive revisions, including an empty baseline', () => {
  for (const ids of [[], ['old']]) {
    const first = versionTeachingPlans(artifact(ids), artifact([...ids, 'new']));
    const second = versionTeachingPlans(first, artifact([...ids, 'new', 'later']));
    expect(second.teachingPlans[0].previousIntroducedObjectiveIds).toEqual(ids);
    expect(versionTeachingPlans(second, structuredClone(second))).toEqual(second);
  }
});
it('moves old equivalent aliases to their historical coverage when content changes', () => {
  const revised = versionTeachingPlans(artifact(['old'], ['legacy-step']), artifact(['old', 'new']));
  const step = revised.teachingPlans[0].steps[0];
  expect(step.legacyStepIds ?? []).not.toContain('legacy-step');
  expect(step.previousRevisions).toContainEqual({ id: 'legacy-step', introducedObjectiveIds: ['old'] });
  expect(versionTeachingPlans(revised, artifact(['old', 'new']))).toEqual(revised);
});
