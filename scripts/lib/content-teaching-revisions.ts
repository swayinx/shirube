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
  const previousPlans = new Map<string, Record<string, any>>((previousArtifact?.teachingPlans ?? []).map(plan => [plan.lessonId, plan]));
  for (const plan of nextArtifact.teachingPlans ?? []) {
    const previous = previousPlans.get(plan.lessonId);
    if (!previous) continue;
    let hasChange = false;
    for (const step of plan.steps) {
      const old = previous.steps.find(candidate => [...identities(candidate)].some(id => identities(step).has(id)));
      if (!old) { hasChange = true; continue; }
      const sameContent = JSON.stringify(contentKey(previousArtifact, old)) === JSON.stringify(contentKey(nextArtifact, step));
      const history = new Map<string, Record<string, any>>([...(old.previousRevisions ?? []), ...(step.previousRevisions ?? [])].map(revision => [revision.id, revision]));
      if (!sameContent) {
        hasChange = true;
        for (const id of [old.id, ...(old.legacyStepIds ?? [])]) history.set(id, { id, introducedObjectiveIds: [...old.introducedObjectiveIds] });
      }
      step.id = sameContent ? old.id : `${rootId(step.id)}.rev-${digest(contentKey(nextArtifact, step))}`;
      history.delete(step.id);
      const aliases = [...new Set([...(step.legacyStepIds ?? []), ...(old.legacyStepIds ?? [])])].filter(id => id !== step.id && !history.has(id));
      if (aliases.length) step.legacyStepIds = aliases;
      else delete step.legacyStepIds;
      if (history.size) step.previousRevisions = [...history.values()];
      else delete step.previousRevisions;
    }
    if (hasChange) plan.previousIntroducedObjectiveIds = [...new Set(previous.previousIntroducedObjectiveIds ?? previous.steps.flatMap(step => step.introducedObjectiveIds))];
    else if (previous.previousIntroducedObjectiveIds !== undefined) plan.previousIntroducedObjectiveIds = [...previous.previousIntroducedObjectiveIds];
  }
  return nextArtifact;
}
