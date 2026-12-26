import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { assertStartupBudget, partitionLevelShard } from '../scripts/lib/partition-level-shards.ts';
import { resolveShardFiles, restoreIndexedRows } from '../src/course/course-shard-hydration';
import { catalogIndex, loadedCourseLevels } from '../src/course/course-shards';

const fixture = () => ({
  schema: 1, level: 'N3',
  catalog: { items: Array.from({ length: 40 }, (_, index) => ({ index, row: [index, `item-${index}`, 'x'.repeat(80)] })), objectives: [], lessons: [], didacticUnits: [] },
  teaching: { plans: Array.from({ length: 40 }, (_, index) => [index, [[index, [index]]]]) },
  media: Array.from({ length: 40 }, (_, index) => ({ index, resource: ['resource', `value-${index}`, 'y'.repeat(40)] })),
  unitRequirements: { units: Object.fromEntries(Array.from({ length: 40 }, (_, index) => [`unit-${index}`, `note-${index}`])), lessons: {} },
});

describe('level shard partitioning', () => {
  it('packs atomically into deterministic parts and preserves every source record', () => {
    const input = fixture();
    const pack = () => partitionLevelShard(input, 380, value => gzipSync(value).byteLength);
    const first = pack(), second = pack();
    expect(first.length).toBeGreaterThan(1);
    expect(first.map(JSON.stringify)).toEqual(second.map(JSON.stringify));
    expect(first.map(part => createHash('sha256').update(JSON.stringify(part)).digest('hex')))
      .toEqual(second.map(part => createHash('sha256').update(JSON.stringify(part)).digest('hex')));
    expect(Math.max(...first.map(part => gzipSync(JSON.stringify(part)).byteLength))).toBeLessThanOrEqual(380);
    expect(first.flatMap(part => part.catalog.items)).toEqual(input.catalog.items);
    expect(first.flatMap(part => part.teaching.plans)).toEqual(input.teaching.plans);
    expect(first.flatMap(part => part.media)).toEqual(input.media);
    expect(Object.assign({}, ...first.map(part => part.unitRequirements.units))).toEqual(input.unitRequirements.units);
  });

  it('fails clearly when one atomic record cannot fit', () => {
    const input = fixture();
    input.catalog.items = [{ index: 0, row: ['large', 'x'.repeat(2000)] }];
    input.teaching.plans = []; input.media = []; input.unitRequirements.units = {};
    expect(() => partitionLevelShard(input, 100)).toThrow(/Atomic record in N3 cannot fit/);
  });

  it('rejects absent parts, repeated indices, incomplete rows, and startup over budget', () => {
    expect(() => resolveShardFiles(['N3'], { N3: ['N3.01.json', 'N3.02.json'] }, { './level-shards/N3.01.json': {} }, [])).toThrow(/Missing course shard file/);
    expect(() => restoreIndexedRows([{ level: 'N3', rows: [{ index: 0, row: [] }, { index: 0, row: [] }] }], 1, 'items')).toThrow(/duplicate items index/);
    expect(() => restoreIndexedRows([{ level: 'N3', rows: [{ index: 0, row: [] }] }], 2, 'items')).toThrow(/incomplete/);
    expect(() => assertStartupBudget(new Map([['manifest', 40], ['part', 61]]), 100)).toThrow(/startup exceeds 1.2 MiB/);
  });

  it('hydrates the current legacy six-file catalog in global order', () => {
    expect(loadedCourseLevels).toEqual(['F', 'N5', 'N4', 'N3', 'N2', 'N1']);
    expect(catalogIndex.globalReviewObjectiveOrder).toHaveLength(5691);
    expect(new Set(catalogIndex.globalReviewObjectiveOrder).size).toBe(catalogIndex.globalReviewObjectiveOrder.length);
    expect(catalogIndex.globalReviewObjectiveOrder.slice(0, 1988)).toHaveLength(1988);
  });
});
