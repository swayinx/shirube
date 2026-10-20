import { inventory, items as draftItems, objectives as draftObjectives, lessons as draftLessons, units as draftUnits, learningPathLessonIds } from './n5-verb-bridge-batch.json';
import type { DidacticUnit, Item, Lesson, Objective, ObjectivePrerequisite, Task } from './catalog';

const review = { status: 'draft' as const, note: 'Paquete integrado como preview; revisión humana pendiente.' };
const sourceById = new Map(inventory.map(entry => [entry.id, entry]));
const kanaObjective = (kana: string, canonicalItems: readonly Item[], canonicalObjectives: readonly Objective[]) => {
  const item = canonicalItems.find(candidate => candidate.form === kana);
  return item && canonicalObjectives.find(objective => objective.itemId === item.id && objective.dimension === 'kana-decoding' && objective.modality === 'reading');
};
const requirementsFor = (item: Item, canonicalItems: readonly Item[], canonicalObjectives: readonly Objective[]): ObjectivePrerequisite[] => [...new Set([...item.form])].map(kana => {
  const objective = kanaObjective(kana, canonicalItems, canonicalObjectives);
  if (!objective) throw new RangeError(`Missing canonical reading prerequisite for ${kana} (${item.id})`);
  return { objectiveId: objective.id, modality: 'reading', relation: 'independent-recall', reason: `La forma ${item.form} contiene ${kana}; se requiere su recuperación independiente.` };
});

export function buildN5VerbBridge(canonicalItems: readonly Item[], canonicalObjectives: readonly Objective[]) {
  const items: Item[] = draftItems.map(item => ({ ...item, review }));
  const itemById = new Map(items.map(item => [item.id, item]));
  const objectives = draftObjectives.map(objective => ({
    ...objective, prerequisites: requirementsFor(itemById.get(objective.itemId)!, canonicalItems, canonicalObjectives),
  })) as unknown as Objective[];
  const lessons = draftLessons.map(lesson => ({
    ...lesson, items: lesson.items.map(id => ({ ...itemById.get(id)! })),
    tasks: lesson.tasks.map(({ answer: _answer, acceptedAnswers: _accepted, inventoryId: _inventory, ...task }) => task) as Task[],
    coverStatus: 'pending-selection',
  })) as unknown as Lesson[];
  const units = draftUnits.map(unit => ({
    ...unit, objectiveIds: objectives.filter(objective => objective.unitId === unit.id).map(objective => objective.id),
    cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente; no se asigna recurso de relleno.' },
  })) as unknown as DidacticUnit[];
  if (sourceById.size !== 4) throw new TypeError('N5.07 inventory changed; review this adapter.');
  return { items, objectives, lessons, units, learningPathLessonIds };
}
