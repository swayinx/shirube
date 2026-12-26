import { gzipSync } from 'node:zlib';

interface LevelShardPart {
  schema: number;
  level: string;
  catalog: Record<string, unknown[]>;
  teaching: { plans: unknown[] };
  media: unknown[];
  unitRequirements: Record<string, Record<string, unknown>>;
}

const emptyShard = (level: string): LevelShardPart => ({ schema: 1, level, catalog: { items: [], objectives: [], lessons: [], didacticUnits: [] }, teaching: { plans: [] }, media: [], unitRequirements: { units: {}, lessons: {} } });
const cloneEmpty = (level: string): LevelShardPart => emptyShard(level);

/** Pack ordered atomic records by compressed size; binary search avoids recompressing every growing prefix. */
export function partitionLevelShard(shard, maxBytes, gzip = (value: string) => gzipSync(value).byteLength) {
  const atoms: Array<[string, string, unknown, unknown?]> = [];
  for (const key of Object.keys(shard.catalog)) for (const entry of shard.catalog[key]) atoms.push(['catalog', key, entry]);
  for (const plan of shard.teaching.plans) atoms.push(['teaching', 'plans', plan]);
  for (const entry of shard.media) atoms.push(['media', '', entry]);
  for (const key of ['units', 'lessons']) for (const [id, value] of Object.entries(shard.unitRequirements[key])) atoms.push(['unitRequirements', key, id, value]);
  const parts: LevelShardPart[] = [];
  for (let start = 0; start < atoms.length;) {
    let low = start + 1, high = atoms.length, best: LevelShardPart | null = null, bestEnd = start;
    while (low <= high) {
      const end = Math.floor((low + high) / 2), candidate = cloneEmpty(shard.level);
      for (const atom of atoms.slice(start, end)) {
        if (atom[0] === 'catalog') candidate.catalog[atom[1]].push(atom[2]);
        else if (atom[0] === 'teaching') candidate.teaching.plans.push(atom[2]);
        else if (atom[0] === 'media') candidate.media.push(atom[2]);
        else candidate.unitRequirements[atom[1]][String(atom[2])] = atom[3];
      }
      if (gzip(JSON.stringify(candidate)) <= maxBytes) { best = candidate; bestEnd = end; low = end + 1; }
      else high = end - 1;
    }
    if (!best) throw new RangeError(`Atomic record in ${shard.level} cannot fit the ${maxBytes} B gzip part budget.`);
    parts.push(best); start = bestEnd;
  }
  return parts.length ? parts : [shard];
}

export function assertStartupBudget(sizes, maxBytes) {
  const total = [...sizes.values()].reduce((sum, size) => sum + size, 0);
  if (total > maxBytes) throw new RangeError(`F–N1 course startup exceeds 1.2 MiB gzip: ${total} B.`);
  return total;
}
