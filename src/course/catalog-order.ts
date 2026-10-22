export type CatalogOrder = {
  schema: 1;
  baselineCommit: string;
  itemIds: string[];
  objectiveIds: string[];
  lessonIds: string[];
};

export type CatalogOrderCandidates = Pick<CatalogOrder, 'itemIds'|'objectiveIds'|'lessonIds'>;

function assertUnique(ids: readonly string[], owner: string) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (typeof id !== 'string' || !id || seen.has(id)) throw new TypeError(`${owner} contains an invalid or duplicate ID: ${id}`);
    seen.add(id);
  }
}

/** Orders available records by the versioned manifest and leaves later IDs appended. */
export function orderCatalogRecords<T extends { id: string }>(records: readonly T[], ids: readonly string[], owner: string): T[] {
  assertUnique(ids, `catalog ${owner} order`);
  const byId = new Map<string, T>();
  for (const record of records) {
    if (!record.id || byId.has(record.id)) throw new TypeError(`catalog ${owner} contains an invalid or duplicate record ID: ${record.id}`);
    byId.set(record.id, record);
  }
  const ordered = ids.flatMap(id => {
    const record = byId.get(id);
    return record ? [record] : [];
  });
  const known = new Set(ids);
  return [...ordered, ...records.filter(record => !known.has(record.id))];
}

/** Extends persisted order once; later generation never inserts a new ID into it. */
export function appendCatalogOrder(order: CatalogOrder, candidates: CatalogOrderCandidates): CatalogOrder {
  if (order.schema !== 1 || !order.baselineCommit) throw new TypeError('Invalid catalog order manifest.');
  const append = (current: string[], next: readonly string[], owner: string) => {
    assertUnique(current, `catalog ${owner} order`);
    const result = [...current];
    const known = new Set(current);
    for (const id of next) {
      if (typeof id !== 'string' || !id) throw new TypeError(`catalog ${owner} candidate has an invalid ID: ${id}`);
      if (known.has(id)) continue;
      known.add(id);
      result.push(id);
    }
    assertCatalogPrefix(current, result, owner);
    return result;
  };
  return {
    ...order,
    itemIds: append(order.itemIds, candidates.itemIds, 'item'),
    objectiveIds: append(order.objectiveIds, candidates.objectiveIds, 'objective'),
    lessonIds: append(order.lessonIds, candidates.lessonIds, 'lesson'),
  };
}

/** Rejects insertion, reordering, or truncation of any previously persisted ID. */
export function assertCatalogPrefix(expected: readonly string[], actual: readonly string[], owner: string): void {
  const mismatch = expected.findIndex((id, index) => actual[index] !== id);
  if (mismatch !== -1 || actual.length < expected.length) {
    const index = mismatch === -1 ? actual.length : mismatch;
    throw new RangeError(`catalog ${owner} prefix changed at ${index}: expected ${expected[index] ?? '<end>'}, received ${actual[index] ?? '<end>'}`);
  }
}
