import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export const validationCatalogPath = 'src/content/validation-catalog.generated.json';

export function extractValidationCatalog(catalog, generatedArtifact, lexiconPool) {
  const generatedItemIds = new Set(generatedArtifact.items.map(item => item.id));
  const generatedObjectiveIds = new Set(generatedArtifact.objectives.map(objective => objective.id));
  const generatedLessonIds = new Set(generatedArtifact.lessons.map(lesson => lesson.id));
  const generatedUnitIds = new Set(generatedArtifact.units.map(unit => unit.id));
  for (const unitId of generatedUnitIds) generatedLessonIds.add(`review.unit.${unitId}`);

  const items = catalog.items.filter(item => !generatedItemIds.has(item.id));
  const objectivesList = catalog.objectives.filter(objective => !generatedObjectiveIds.has(objective.id));
  const lessons = catalog.lessons.filter(lesson => !generatedLessonIds.has(lesson.id));
  const units = catalog.didacticUnits.filter(unit => !generatedUnitIds.has(unit.id));
  const objectives = new Map<string, Record<string, any>>(objectivesList.map(objective => [objective.id, objective]));
  const taughtKanaSupportItemIds = new Set<string>();
  for (const lesson of lessons) {
    if (lesson.review) continue;
    const recoverableObjectives = new Set(lesson.tasks.filter(task => task.mode !== 'review').map(task => task.objectiveId));
    for (const objectiveId of lesson.introducedObjectiveIds) {
      const objective = objectives.get(objectiveId);
      if (objective?.modality === 'reading' && ['kana-decoding', 'kana-structure-retrieval'].includes(objective.dimension) && recoverableObjectives.has(objectiveId)) taughtKanaSupportItemIds.add(objective.itemId);
    }
  }

  return {
    items: items.map(({ id, form, forms, reading, readings, contentRole }) => ({ id, form, forms, reading, readings, ...(contentRole ? {contentRole} : {}) })),
    objectiveIds: objectivesList.map(objective => objective.id),
    lessonIds: lessons.map(lesson => lesson.id),
    unitIds: units.map(unit => unit.id),
    taughtKanaSupportItemIds: [...taughtKanaSupportItemIds],
    canonicalObjectives: [...new Map([...catalog.objectives, ...generatedArtifact.objectives]
      .map(objective => [objective.id, objective])).values()]
      .map(({ id, itemId, modality, dimension }) => ({ id, itemId, modality, dimension })),
    lexicalCandidates: (Object.values(lexiconPool?.candidatesByBand ?? {}).flat() as Array<{ word: string; reading: string; jmdictId: number; senseIds: string[] }>)
      .map(({ word, reading, jmdictId, senseIds }) => ({ word, reading, jmdictId, senseIds }))
      .sort((a, b) => a.word.localeCompare(b.word, 'ja') || a.reading.localeCompare(b.reading, 'ja') || a.jmdictId - b.jmdictId),
  };
}

export async function validationCatalogInputs(root) {
  const courseDir = path.join(root, 'src/course');
  const entries = await readdir(courseDir, { withFileTypes: true });
  const courseSources = entries
    .filter(entry => entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.json')))
    .map(entry => `src/course/${entry.name}`);
  return [...courseSources, 'src/generated/curriculum-index.json', 'src/content/lexicon-pool.generated.json', 'scripts/lib/content-validation-catalog.ts', 'scripts/generate-validation-catalog.ts']
    .sort();
}

export async function hashValidationCatalogInputs(root) {
  const inputHashes = {};
  for (const file of await validationCatalogInputs(root)) {
    const bytes = await readFile(path.join(root, file));
    inputHashes[file] = createHash('sha256').update(bytes).digest('hex');
  }
  return inputHashes;
}

export async function assertValidationCatalogFresh(root, artifact) {
  if (artifact?.schema !== 1 || !artifact.inputHashes || !artifact.catalog) {
    throw new Error(`${validationCatalogPath}: índice ausente o con formato inválido; ejecuta npm run generate:validation-catalog.`);
  }
  const current = await hashValidationCatalogInputs(root);
  const expectedPaths = Object.keys(current);
  const recordedPaths = Object.keys(artifact.inputHashes);
  const changed = expectedPaths.filter(file => artifact.inputHashes[file] !== current[file]);
  const missing = recordedPaths.filter(file => !(file in current));
  if (changed.length || missing.length) {
    const details = [...changed.map(file => `${file} (cambió)`), ...missing.map(file => `${file} (ya no existe en el conjunto de entradas)`)];
    throw new Error(`${validationCatalogPath}: índice obsoleto (${details.join(', ')}); ejecuta npm run generate:validation-catalog.`);
  }
  return artifact.catalog;
}
