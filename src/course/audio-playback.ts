/** Browser media clocks can round segment boundaries; this is precision, not a learning threshold. */
const boundaryPrecisionSeconds = 0.001;
export function audioPlayedCompletely(duration: number, played: Pick<TimeRanges, 'length' | 'start' | 'end'>): boolean {
  if (!Number.isFinite(duration) || duration <= 0 || !played.length) return false;
  let coveredUntil = 0;
  for (let index = 0; index < played.length; index++) {
    const start = played.start(index), end = played.end(index);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > coveredUntil + boundaryPrecisionSeconds || end < start) return false;
    coveredUntil = Math.max(coveredUntil, end);
  }
  return coveredUntil >= duration - boundaryPrecisionSeconds;
}
