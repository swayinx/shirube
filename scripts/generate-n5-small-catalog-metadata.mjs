import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const sources = ['n5-numbers-prices-batch.json', 'n5-time-agenda-batch.json', 'n5-journeys-action-place-batch.json'];
const output = resolve('src/course/n5-small-catalog-metadata.json');
const bundles = await Promise.all(sources.map(async name => JSON.parse(await readFile(resolve('src/course', name), 'utf8'))));
const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
let projected;
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const builder = await server.ssrLoadModule('/src/course/n5-small-batches.ts');
  projected = builder.buildN5SmallBatches(catalog.items, catalog.objectives);
} finally { await server.close(); }
const counterItems = projected.items.filter(item => item.id.startsWith('pattern.n5counter.'));
const counterObjectives = projected.objectives.filter(objective => objective.unitId === 'ud.n5.counters');
const counterLessons = projected.lessons.filter(lesson => lesson.id.startsWith('lesson.n5counter.'));
const counterUnits = projected.units.filter(unit => unit.id === 'ud.n5.counters');
const journeySource = bundles[2];
const metadata = {
  schema: 1,
  items: [...bundles.flatMap(source => source.items.map(({ id, review }) => ({ id, review }))), ...counterItems.map(({ id, review }) => ({ id, review }))],
  objectives: [...bundles.flatMap(source => source.objectives.map(({ objectiveDependencies = [], ...objective }) => ({
    ...objective,
    prerequisites: [...objective.prerequisites, ...objectiveDependencies.map(objectiveId => ({ objectiveId, modality: 'written-production', relation: 'independent-recall', reason: 'Recupera primero el cardinal correspondiente antes de producir su precio con 円.' }))],
  }))), ...counterObjectives],
  lessons: [...bundles.flatMap(source => source.lessons.map(({ intro: _intro, ...lesson }) => {
    const plan = source.teachingPlans.find(value => value.lessonId === lesson.id);
    return { ...lesson, reference: lesson.editorialId, coverTone: 'application', payloadLoading: 'deferred', itemIds: [...new Set([...lesson.itemIds, ...(plan?.steps ?? []).flatMap(step => step.itemIds)])], introducedObjectiveIds: [...new Set((plan?.steps ?? []).flatMap(step => step.introducedObjectiveIds))], tasks: lesson.tasks.map(({ prompt: _prompt, stimulus: _stimulus, answer: _answer, acceptedAnswers: _acceptedAnswers, acceptedVariants: _acceptedVariants, lexemeId: _lexemeId, sourceRef: _sourceRef, kanaRequirement: _kanaRequirement, ...task }) => task) };
  })), ...counterLessons.map(({ items, intro: _intro, ...lesson }) => ({ ...lesson, itemIds: items.map(item => item.id), tasks: lesson.tasks.map(({ prompt: _prompt, stimulus: _stimulus, acceptedAnswers: _answers, ...task }) => task) }))],
  units: [...bundles.filter(source => source !== bundles[2]).flatMap(source => source.units.map(unit => ({
    id: unit.id, title: unit.title, description: unit.scope, coverTone: 'application', status: 'draft', editorialIds: unit.editorialIds,
    parts: unit.editorialIds.map(editorialId => ({ id: `part.${editorialId.toLowerCase().replaceAll('.', '-')}`, editorialId, sourceHref: `temario-02-n5-n4.md#${editorialId.split('.').slice(0, 2).join('-')}`, scope: source.scope.included.filter(entry => entry.includes(editorialId)).join(' ') || unit.scope, status: 'partial', lessonIds: source.lessons.filter(lesson => lesson.editorialId === editorialId || lesson.tasks.some(task => source.objectives.some(objective => objective.id === task.objectiveId && objective.editorialId === editorialId))).map(lesson => lesson.id) })),
    lessons: unit.lessons, objectiveIds: source.objectives.filter(objective => unit.editorialIds.includes(objective.editorialId)).map(objective => objective.id), cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente de selección; derechos y revisión humana pendientes, sin relleno.' }, review: { status: 'draft', note: 'Contenido parcial; revisión humana, medios y derechos pendientes.' }, requirements: (source.modalityRequirements ?? []).map(({ modality, status, note }) => ({ modality, status, basis: note })),
  }))), ...counterUnits, ...journeySource.units.map(unit => ({
    id: unit.id, title: unit.title, description: unit.scope, coverTone: 'application', status: 'draft', editorialIds: unit.editorialIds,
    parts: unit.editorialIds.map(editorialId => ({ id: `part.${editorialId.toLowerCase().replaceAll('.', '-')}`, editorialId, sourceHref: `temario-02-n5-n4.md#${editorialId.split('.').slice(0, 2).join('-')}`, scope: journeySource.scope.included.filter(entry => entry.includes(editorialId)).join(' ') || unit.scope, status: 'partial', lessonIds: journeySource.lessons.filter(lesson => lesson.editorialId === editorialId || lesson.tasks.some(task => journeySource.objectives.some(objective => objective.id === task.objectiveId && objective.editorialId === editorialId))).map(lesson => lesson.id) })),
    lessons: unit.lessons, objectiveIds: journeySource.objectives.filter(objective => unit.editorialIds.includes(objective.editorialId)).map(objective => objective.id), cover: { status: 'pending-selection', unique: true, note: 'Portada propia pendiente de selección; derechos y revisión humana pendientes, sin relleno.' }, review: { status: 'draft', note: 'Contenido parcial; revisión humana, medios y derechos pendientes.' }, requirements: (journeySource.modalityRequirements ?? []).map(({ modality, status, note }) => ({ modality, status, basis: note })),
  }))],
  learningPathLessonIds: [...bundles.filter(source => source !== journeySource).flatMap(source => source.lessons.map(lesson => lesson.id)), ...counterLessons.map(lesson => lesson.id), ...journeySource.lessons.map(lesson => lesson.id)],
};
const expected = `${JSON.stringify(metadata, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const current = await readFile(output, 'utf8').catch(() => '');
  if (current !== expected) throw new Error('N5 small catalog metadata is stale; run npm run generate:n5-small-catalog-metadata.');
} else await writeFile(output, expected);
console.log(`N5 small catalog metadata ${process.argv.includes('--check') ? 'current' : 'generated'}: ${metadata.lessons.length} lessons.`);
