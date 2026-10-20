import manifestSource from './level-shards/manifest.json';
import f from './level-shards/F.json';
import n5 from './level-shards/N5.json';
import n4 from './level-shards/N4.json';
import n3 from './level-shards/N3.json';
import n2 from './level-shards/N2.json';
import n1 from './level-shards/N1.json';

type IndexedRow = { index: number; row: unknown[] };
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
const shards = [f, n5, n4, n3, n2, n1] as unknown as LevelShard[];
if (manifest.schema !== 1 || manifest.levels.length !== shards.length || shards.some((shard, index) =>
  shard.schema !== 1 || shard.level !== manifest.levels[index])) {
  throw new TypeError('Incomplete or out-of-order course level shards.');
}

function rowsFor(key: keyof LevelShard['catalog'], count: number): unknown[][] {
  const rows = new Array<unknown[]>(count);
  const seen = new Uint8Array(count);
  for (const shard of shards) for (const entry of shard.catalog[key]) {
    if (!Number.isInteger(entry.index) || entry.index < 0 || entry.index >= count || seen[entry.index]) {
      throw new RangeError(`Invalid or duplicate ${key} index in ${shard.level} shard.`);
    }
    rows[entry.index] = entry.row;
    seen[entry.index] = 1;
  }
  if (seen.some(value => value === 0)) throw new TypeError(`Course ${key} shards are incomplete.`);
  return rows;
}

function mergeRecord<K extends 'units'|'lessons'>(key: K, expectedIds: string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const shard of shards) for (const [id, value] of Object.entries(shard.unitRequirements[key])) {
    if (Object.hasOwn(result, id)) throw new TypeError(`Duplicate ${key} record in course shards: ${id}`);
    result[id] = value;
  }
  if (result && Object.keys(result).length !== expectedIds.length || expectedIds.some(id => !Object.hasOwn(result, id))) {
    throw new TypeError(`Course ${key} shards are incomplete.`);
  }
  return result;
}

const teachingPlans = shards.flatMap(shard => shard.teaching.plans).sort((a, b) => a[0] - b[0]);
if (teachingPlans.length !== manifest.counts.teachingPlans || new Set(teachingPlans.map(plan => plan[0])).size !== teachingPlans.length) {
  throw new TypeError('Course teaching shards are incomplete or contain duplicate lesson plans.');
}
const mediaEntries = shards.flatMap(shard => shard.media).sort((a, b) => a.index - b.index);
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
