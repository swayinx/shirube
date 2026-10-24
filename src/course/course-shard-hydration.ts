export type IndexedRow = { index: number; row: unknown[] };

export function resolveShardFiles(levels: string[], filesByLevel: Record<string, string[]> | undefined, available: Record<string, unknown>, legacy: string[]): string[] {
  const files = filesByLevel ? levels.flatMap(level => filesByLevel[level] ?? []) : legacy;
  if (!files.length || (filesByLevel && levels.some(level => !filesByLevel[level]?.length))) throw new TypeError('Incomplete course shard file map.');
  for (const file of files) if (!Object.hasOwn(available, `./level-shards/${file}`)) throw new TypeError(`Missing course shard file: ${file}`);
  return files;
}

export function restoreIndexedRows(entries: Array<{ level: string; rows: IndexedRow[] }>, count: number, key: string): unknown[][] {
  const rows = new Array<unknown[]>(count), seen = new Uint8Array(count);
  for (const shard of entries) for (const entry of shard.rows) {
    if (!Number.isInteger(entry.index) || entry.index < 0 || entry.index >= count || seen[entry.index]) throw new RangeError(`Invalid or duplicate ${key} index in ${shard.level} shard.`);
    rows[entry.index] = entry.row; seen[entry.index] = 1;
  }
  if (seen.some(value => value === 0)) throw new TypeError(`Course ${key} shards are incomplete.`);
  return rows;
}
