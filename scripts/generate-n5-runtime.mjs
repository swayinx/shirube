import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createServer } from 'vite';

const output = resolve('src/course/n5-content.runtime.json');
const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const [catalog, bridge, inflections] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog.ts'),
    server.ssrLoadModule('/src/course/n5-verb-bridge-runtime.ts'),
    server.ssrLoadModule('/src/course/n5-inflections-runtime.ts'),
  ]);
  const baseObjectives = catalog.objectives.filter(objective => objective.unitId !== 'ud.n5.verb-bridge');
  const n5ItemIds = new Set(catalog.objectives.filter(objective => objective.unitId === 'ud.n5.verb-bridge').map(objective => objective.itemId));
  const baseItems = catalog.items.filter(item => !n5ItemIds.has(item.id));
  const bridgeBatch = bridge.buildN5VerbBridge(baseItems, baseObjectives);
  const inflectionBatch = inflections.buildN5Inflections([...baseItems, ...bridgeBatch.items], [...baseObjectives, ...bridgeBatch.objectives]);
  const fullItems = [...bridgeBatch.items, ...inflectionBatch.items];
  const stubItems = fullItems.map(({ id, review }) => ({ id, form: '', reading: '', review, payloadLoading: 'deferred' }));
  const stubById = new Map(stubItems.map(item => [item.id, item]));
  const lessons = [...bridgeBatch.lessons, ...inflectionBatch.lessons].map(lesson => ({
    ...lesson,
    payloadLoading: 'deferred',
    items: lesson.items.map(item => stubById.get(item.id)),
    tasks: lesson.tasks.map(({ prompt: _prompt, acceptedAnswers: _acceptedAnswers, ...task }) => ({ ...task, payloadLoading: 'deferred' })),
  }));
  const bridgeUnit = bridgeBatch.units[0];
  const inflectionUnit = inflectionBatch.units[0];
  const unit = {
    ...bridgeUnit,
    title: 'N5 · Uso verbal: cortesía y primeras flexiones',
    description: 'Paquete draft/preview con nueve actividades y compuertas propias.',
    editorialIds: [...bridgeUnit.editorialIds, ...inflectionUnit.editorialIds],
    parts: [...bridgeUnit.parts, ...inflectionUnit.parts],
    lessons: lessons.map(lesson => lesson.id),
    objectiveIds: [...bridgeBatch.objectives, ...inflectionBatch.objectives].map(objective => objective.id),
    payloadLoading: 'deferred',
  };
  const runtime = {
    items: stubItems,
    objectives: [...bridgeBatch.objectives, ...inflectionBatch.objectives],
    lessons,
    units: [unit],
    learningPathLessonIds: [...bridgeBatch.learningPathLessonIds, ...inflectionBatch.learningPathLessonIds],
  };
  const pretty = `${JSON.stringify(runtime, null, 2)}\n`;
  if (process.argv.includes('--check')) {
    const current = await readFile(output, 'utf8').catch(() => '');
    if (current !== pretty) throw new Error('N5 runtime metadata stale; run npm run generate:n5-runtime.');
  } else await writeFile(output, pretty);
  console.log(`N5 runtime metadata ${process.argv.includes('--check') ? 'current' : 'generated'}: ${lessons.length} deferred lessons, ${fullItems.length} item stubs.`);
} finally { await server.close(); }
