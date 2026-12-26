#!/usr/bin/env node
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertStartupBudget, partitionLevelShard } from './lib/partition-level-shards.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'src/course/level-shards');
const check = process.argv.includes('--check');
const levels = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const rank = new Map<string, number>(levels.map((level, index) => [level, index]));
const pretty = value => `${JSON.stringify(value, null, 2)}\n`;
const partBudget = 150 * 1024;
const startupBudget = 1.2 * 1024 * 1024;
const read = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const editorialLevel = value => String(value ?? '').match(/(?:^|[^A-Z0-9])(F|N[1-5])\./u)?.[1];
const idLevel = value => String(value ?? '').match(/(?:^|\.)(n[1-5])(?:\.|-|$)/iu)?.[1]?.toUpperCase();
const firstLevel = (values: string[]): string | undefined => [...new Set(values.filter(value => rank.has(value)))].sort((a, b) => (rank.get(a) ?? 99) - (rank.get(b) ?? 99))[0];

const [catalog, teaching, media, requirements] = await Promise.all([
  read('src/course/lesson-payloads/catalog-index.json'),
  read('src/course/teaching-index.generated.json'),
  read('src/course/media-runtime.json'),
  read('src/course/unit-requirements.runtime.json'),
]);
assert.equal(catalog.schema, 9, 'The level sharder only accepts catalog schema 9.');

const itemIds = catalog.items.map(row => row[0]);
const objectiveIds = catalog.objectives.map((row, index) => {
  const [id, itemIndex, , , dimensionIndex] = row;
  return typeof id === 'string' ? id : `obj.${itemIds[itemIndex]}.${catalog.dimensions[dimensionIndex]}`;
});
const lessonIds = catalog.lessons.map(row => row[0]);
const unitIds = catalog.didacticUnits.map(row => row[0]);
const unitLevels = catalog.didacticUnits.map((row, index) => firstLevel(row[4].map(part => editorialLevel(part[1]))) ?? idLevel(unitIds[index]) ?? 'F');
const objectiveLevels = catalog.objectives.map(row => unitLevels[row[2]] ?? 'F');
const levelsByItem = new Map<number, string[]>(itemIds.map((_, index) => [index, []]));
catalog.objectives.forEach((row, index) => levelsByItem.get(row[1])?.push(objectiveLevels[index]));
const itemLevels = itemIds.map((id, index) => firstLevel(levelsByItem.get(index) ?? []) ?? idLevel(id) ?? 'F');

const teachingByLesson = new Map<string, any>(teaching.plans.map(row => [row[0], row]));
const lessonLevels = catalog.lessons.map((row, index) => {
  if (row.length === 3) return unitLevels[row[1]] ?? 'F';
  return editorialLevel(row[1]) ?? unitLevels[row[10]] ??
    firstLevel((teachingByLesson.get(index)?.[1] ?? []).flatMap(step => step[1].map(objectiveIndex => objectiveLevels[objectiveIndex]))) ?? 'F';
});

const shards: Record<string, { schema: number; level: string; catalog: Record<string, any[]>; teaching: { plans: any[] }; media: any[]; unitRequirements: Record<string, Record<string, any>> }> = Object.fromEntries(levels.map(level => [level, {
  schema: 1,
  level,
  catalog: { items: [], objectives: [], lessons: [], didacticUnits: [] },
  teaching: { plans: [] },
  media: [],
  unitRequirements: { units: {}, lessons: {} },
}]));
const addRows = (rows, values, owners) => rows.forEach((row, index) => shards[owners[index]].catalog[values].push({ index, row }));
addRows(catalog.items, 'items', itemLevels);
addRows(catalog.objectives, 'objectives', objectiveLevels);
addRows(catalog.lessons, 'lessons', lessonLevels);
addRows(catalog.didacticUnits, 'didacticUnits', unitLevels);
for (const plan of teaching.plans) shards[lessonLevels[plan[0]]].teaching.plans.push(plan);
for (const [unitId, value] of Object.entries(requirements.units)) {
  const index = unitIds.indexOf(unitId);
  assert.notEqual(index, -1, `Unit requirements include an unknown unit: ${unitId}`);
  shards[unitLevels[index]].unitRequirements.units[unitId] = value;
}
for (const [lessonId, value] of Object.entries(requirements.lessons)) {
  const index = lessonIds.indexOf(lessonId);
  assert.notEqual(index, -1, `Lesson descriptions include an unknown lesson: ${lessonId}`);
  shards[lessonLevels[index]].unitRequirements.lessons[lessonId] = value;
}

const unitLevelById = new Map<string, string>(unitIds.map((id, index) => [id, unitLevels[index]]));
const lessonLevelById = new Map<string, string>(lessonIds.map((id, index) => [id, lessonLevels[index]]));
const itemLevelById = new Map<string, string>(itemIds.map((id, index) => [id, itemLevels[index]]));
function mediaOwner(resource) {
  let itemIdsForMedia: string[] = [], targets: string[] = [];
  if (Array.isArray(resource)) {
    if (resource[0] === 'voicevox') itemIdsForMedia = resource[3] ?? [];
    else { itemIdsForMedia = resource[2] ?? []; targets = [String(resource[0]).replace(/^thematic\./u, '')]; }
  } else if (resource && typeof resource === 'object') {
    itemIdsForMedia = [...(resource.itemIds ?? []), ...(resource.semantic?.itemIds ?? [])];
    targets = resource.coverFor ?? [];
  }
  return firstLevel([
    ...itemIdsForMedia.map(id => itemLevelById.get(id) ?? idLevel(id)),
    ...targets.map(id => unitLevelById.get(id) ?? lessonLevelById.get(id) ?? idLevel(id)),
  ].filter((value): value is string => typeof value === 'string')) ?? 'F';
}
media.resources.forEach((resource, index) => shards[String(mediaOwner(resource))].media.push({ index, resource }));

const manifest: Record<string, any> = {
  schema: 1,
  levels,
  catalog: {
    schema: catalog.schema,
    modalities: catalog.modalities,
    dimensions: catalog.dimensions,
    prerequisiteRelations: catalog.prerequisiteRelations,
    prerequisiteReasons: catalog.prerequisiteReasons,
    prerequisiteTemplates: catalog.prerequisiteTemplates,
    taskTemplates: catalog.taskTemplates,
    globalReviewExcludedObjectiveIndices: catalog.globalReviewExcludedObjectiveIndices,
    ...(catalog.globalReviewObjectiveOrder?{globalReviewObjectiveOrder:catalog.globalReviewObjectiveOrder}:{}),
    itemIds,
    objectiveIds,
    lessonIds,
    unitIds,
    learningPathLessonIds: catalog.learningPathLessonIds,
    responseSpecs: catalog.responseSpecs,
    taskKinds: catalog.taskKinds,
    taskModes: catalog.taskModes,
  },
  teaching: {
    sourceSha256: teaching.sourceSha256,
    teachingSourceSha256: teaching.teachingSourceSha256,
    publicationIssueStrings: teaching.publicationIssueStrings,
    reviewRecords: teaching.reviewRecords,
  },
  media: Object.fromEntries(Object.entries(media).filter(([key]) => key !== 'resources')),
  counts: {
    items: itemIds.length,
    objectives: objectiveIds.length,
    lessons: lessonIds.length,
    didacticUnits: unitIds.length,
    teachingPlans: teaching.plans.length,
    mediaResources: media.resources.length,
  },
};

manifest.shardFilesByLevel = {};
const outputs = new Map<string, string>();
for (const level of levels) {
  const parts = partitionLevelShard(shards[level], partBudget);
  const names = parts.length === 1 ? [`${level}.json`] : parts.map((_, index) => `${level}.${String(index + 1).padStart(2, '0')}.json`);
  manifest.shardFilesByLevel[level] = names;
  names.forEach((name, index) => outputs.set(name, JSON.stringify(parts[index])));
}
outputs.set('manifest.json', pretty(manifest));
const sizes = new Map([...outputs].map(([name, content]) => [name, gzipSync(content).byteLength]));
const largestShard = Math.max(...[...sizes].filter(([name]) => name !== 'manifest.json').map(([, size]) => size));
const startupBytes = assertStartupBudget(sizes, startupBudget);
assert.ok(largestShard <= partBudget, `Level shard part exceeds 150 KiB gzip: ${largestShard} B.`);

const stale: string[] = [];
if (!check) await mkdir(dir, { recursive: true });
for (const [name, content] of outputs) {
  const file = path.join(dir, name);
  if (check) {
    let current = '';
    try { current = await readFile(file, 'utf8'); } catch { /* Generated output is missing. */ }
    if (current !== content) stale.push(name);
  } else await writeFile(file, content);
}
if (check) {
  for (const name of await readdir(dir).catch(() => [])) if (!outputs.has(name)) stale.push(name);
  assert.equal(stale.length, 0, `Level shards missing or stale: ${stale.join(', ')}`);
} else {
  for (const name of await readdir(dir)) if (!outputs.has(name)) await rm(path.join(dir, name), { recursive: true, force: true });
}
console.log(`Level shards ${check ? 'current' : 'generated'}: ${levels.map(level => `${level} ${manifest.shardFilesByLevel[level].length} part(s)`).join(', ')}; max ${largestShard} B, startup ${startupBytes} B gzip, ${itemIds.length} items / ${objectiveIds.length} objectives / ${lessonIds.length} lessons.`);
