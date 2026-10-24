import manifestSource from './level-shards/manifest.json';
const shardModules = import.meta.glob(['./level-shards/*.json', '!./level-shards/manifest.json'], { eager: true, import: 'default' }) as Record<string, unknown>;
import { resolveShardFiles, restoreIndexedRows, type IndexedRow } from './course-shard-hydration';

type LevelShard = {
  schema: 1;
  level: string;
  catalog: Record<'items'|'objectives'|'lessons'|'didacticUnits', IndexedRow[]>;
  teaching: { plans: Array<[number, ...unknown[]]> };
  media: Array<{ index: number; resource: unknown }>;
  unitRequirements: { units: Record<string, unknown>; lessons: Record<string, string> };
};
type ShardManifest = {
  schema: 1;
  levels: string[];
  shardFilesByLevel?: Record<string, string[]>;
  catalog: Record<string, unknown> & { itemIds: string[]; objectiveIds: string[]; lessonIds: string[]; unitIds: string[] };
  teaching: {
    sourceSha256: string;
    teachingSourceSha256: string;
    publicationIssueStrings: string[];
    reviewRecords: unknown[];
  };
  media: Record<string, unknown>;
  counts: { items: number; objectives: number; lessons: number; didacticUnits: number; teachingPlans: number; mediaResources: number };
};

const manifest = manifestSource as ShardManifest;
const legacyFiles = ['F.json', 'N5.json', 'N4.json', 'N3.json', 'N2.json', 'N1.json'];
if (manifest.schema !== 1 || manifest.levels.length !== legacyFiles.length) {
  throw new TypeError('Incomplete or invalid course shard manifest.');
}
const files = resolveShardFiles(manifest.levels, manifest.shardFilesByLevel, shardModules, legacyFiles);
const shards = files.map(file => shardModules[`./level-shards/${file}`] as LevelShard | undefined);
const expectedLevels = manifest.shardFilesByLevel
  ? manifest.levels.flatMap(level => (manifest.shardFilesByLevel?.[level] ?? []).map(() => level))
  : manifest.levels;
if (shards.some((shard, index) => !shard || shard.schema !== 1 || shard.level !== expectedLevels[index])) {
  throw new TypeError('Incomplete or out-of-order course level shards.');
}
const loadedShards = shards as LevelShard[];

function rowsFor(key: keyof LevelShard['catalog'], count: number): unknown[][] {
  return restoreIndexedRows(loadedShards.map(shard => ({ level: shard.level, rows: shard.catalog[key] })), count, key);
}

function mergeRecord<K extends 'units'|'lessons'>(key: K, expectedIds: string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const shard of loadedShards) for (const [id, value] of Object.entries(shard.unitRequirements[key])) {
    if (Object.hasOwn(result, id)) throw new TypeError(`Duplicate ${key} record in course shards: ${id}`);
    result[id] = value;
  }
  if (result && Object.keys(result).length !== expectedIds.length || expectedIds.some(id => !Object.hasOwn(result, id))) {
    throw new TypeError(`Course ${key} shards are incomplete.`);
  }
  return result;
}

const teachingPlans = loadedShards.flatMap(shard => shard.teaching.plans).sort((a, b) => a[0] - b[0]);
if (teachingPlans.length !== manifest.counts.teachingPlans || new Set(teachingPlans.map(plan => plan[0])).size !== teachingPlans.length) {
  throw new TypeError('Course teaching shards are incomplete or contain duplicate lesson plans.');
}
const mediaEntries = loadedShards.flatMap(shard => shard.media).sort((a, b) => a.index - b.index);
if (mediaEntries.length !== manifest.counts.mediaResources || mediaEntries.some((entry, index) => entry.index !== index)) {
  throw new TypeError('Course media shards are incomplete or out of order.');
}

export const catalogIndex = {
  ...manifest.catalog,
  items: rowsFor('items', manifest.counts.items),
  objectives: rowsFor('objectives', manifest.counts.objectives),
  lessons: rowsFor('lessons', manifest.counts.lessons),
  didacticUnits: rowsFor('didacticUnits', manifest.counts.didacticUnits),
};
export const teachingIndex = { ...manifest.teaching, plans: teachingPlans };
export const mediaIndex = { ...manifest.media, resources: mediaEntries.map(entry => entry.resource) };
export const unitRequirementsIndex = {
  units: mergeRecord('units', manifest.catalog.unitIds),
  lessons: mergeRecord('lessons', manifest.catalog.lessonIds),
};
export const loadedCourseLevels = [...manifest.levels];
