import { createHash } from 'node:crypto';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
const rootId = id => id.replace(/\.rev-[a-f0-9]{16}$/u, '');
const identities = step => new Set([step.id, rootId(step.id), ...(step.legacyStepIds ?? []), ...(step.previousRevisions ?? []).map(revision => revision.id)]);
const shownItem = (artifact, id) => {
  const item = artifact.items?.find(value => value.id === id);
  return item ? { id, form: item.form, reading: item.reading, meaning: item.meaning, meanings: item.meanings } : { id };
};
const contentKey = (artifact, step) => ({
  kind: step.kind, title: step.title, paragraphs: step.paragraphs, itemIds: step.itemIds,
  introducedObjectiveIds: step.introducedObjectiveIds,
  examples: (step.examples ?? []).map(({ itemId, context, note, segments }) => ({ itemId, context, note, segments, item: shownItem(artifact, itemId) })),
  items: step.itemIds.map(id => shownItem(artifact, id)),
});

/** Assigns deterministic IDs to materially revised teaching steps; mutates and returns nextArtifact. */
export function versionTeachingPlans(previousArtifact, nextArtifact) {
  const previousPlans = new Map((previousArtifact?.teachingPlans ?? []).map(plan => [plan.lessonId, plan]));
  for (const plan of nextArtifact.teachingPlans ?? []) {
    const previous = previousPlans.get(plan.lessonId);
    if (!previous) continue;
    let hasChange = false;
    for (const step of plan.steps) {
      const old = previous.steps.find(candidate => [...identities(candidate)].some(id => identities(step).has(id)));
      if (!old) { hasChange = true; continue; }
      const previousRevisions = [...(step.previousRevisions ?? []), ...(old.previousRevisions ?? []),
        { id: old.id, introducedObjectiveIds: [...old.introducedObjectiveIds] }];
      const aliases = [...new Set([...(step.legacyStepIds ?? []), ...(old.legacyStepIds ?? [])])];
      if (aliases.length) step.legacyStepIds = aliases;
      else delete step.legacyStepIds;
      const sameContent = JSON.stringify(contentKey(previousArtifact, old)) === JSON.stringify(contentKey(nextArtifact, step));
      if (sameContent) {
        step.id = old.id;
        const revisions = [...new Map(previousRevisions.filter(revision => revision.id !== step.id).map(revision => [revision.id, revision])).values()];
        if (revisions.length) step.previousRevisions = revisions;
        else delete step.previousRevisions;
        continue;
      }
      hasChange = true;
      const baseId = step.id.replace(/\.rev-[a-f0-9]{16}$/u, '');
      step.id = `${baseId}.rev-${digest(contentKey(nextArtifact, step))}`;
      step.previousRevisions = [...new Map(previousRevisions.filter(revision => revision.id !== step.id).map(revision => [revision.id, revision])).values()];
    }
    if (hasChange) plan.previousIntroducedObjectiveIds = [...new Set([...(previous.previousIntroducedObjectiveIds ?? []), ...previous.steps.flatMap(step => step.introducedObjectiveIds)])];
    else if (previous.previousIntroducedObjectiveIds?.length) plan.previousIntroducedObjectiveIds = [...previous.previousIntroducedObjectiveIds];
  }
  return nextArtifact;
}
