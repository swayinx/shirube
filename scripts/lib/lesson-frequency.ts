const normalize = value => typeof value === 'string' ? value.normalize('NFC').trim() : '';
const pairKey = (word, reading) => `${normalize(word)}\0${normalize(reading)}`;

export function indexFrequencyCandidates(candidatesByBand: Record<string, Array<{ word?: string; reading?: string; jmdictId?: number; priority?: boolean; priorityTags?: string[] }>> = {}) {
  const index = new Map<string, Map<number, { priority: boolean; priorityTags: string[] }>>();
  for (const candidate of Object.values(candidatesByBand).flat()) {
    const key = pairKey(candidate.word, candidate.reading);
    if (key === '\0' || typeof candidate.jmdictId !== 'number' || !Number.isSafeInteger(candidate.jmdictId)) continue;
    const ids = index.get(key) ?? new Map();
    const current = ids.get(candidate.jmdictId);
    if (current) {
      current.priority ||= candidate.priority === true;
      current.priorityTags = [...new Set([...current.priorityTags, ...(candidate.priorityTags ?? [])])];
    } else ids.set(candidate.jmdictId, { priority: candidate.priority === true, priorityTags: [...(candidate.priorityTags ?? [])] });
    index.set(key, ids);
  }
  return index;
}

function declaredJmdictId(entry) {
  const lexicalId = entry.lexicalResolution?.jmdictId;
  if (Number.isSafeInteger(lexicalId)) return lexicalId;
  const sourceId = entry.source?.jmdictId;
  return Number.isSafeInteger(sourceId) ? sourceId : undefined;
}

export function lessonSelectionFrequency(entries, candidateIndex) {
  const pairs = new Map();
  for (const entry of entries ?? []) {
    if (entry.densityRole === 'support') continue;
    const word = normalize(entry.lemma ?? entry.word);
    const reading = normalize(entry.reading);
    if (!word || !reading) continue;
    const key = pairKey(word, reading);
    const pair = pairs.get(key) ?? { word, reading, ids: new Set() };
    const id = declaredJmdictId(entry);
    if (id !== undefined) pair.ids.add(id);
    pairs.set(key, pair);
  }
  const ranks: number[] = [];
  let commonCount = 0;
  let sampleSize = 0;
  for (const pair of pairs.values()) {
    const candidates = candidateIndex?.get(pairKey(pair.word, pair.reading));
    if (!candidates) continue;
    const ids = pair.ids.size ? [...pair.ids] : candidates.size === 1 ? [...candidates.keys()] : [];
    if (ids.length !== 1) continue;
    const candidate = candidates.get(ids[0]);
    if (!candidate) continue;
    sampleSize++;
    if (candidate.priority) commonCount++;
    for (const tag of candidate.priorityTags) {
      const match = /^nf(\d+)$/u.exec(tag);
      if (match) ranks.push(Number(match[1]));
    }
  }
  if (!sampleSize) return undefined;
  ranks.sort((a, b) => a - b);
  const middle = Math.floor(ranks.length / 2);
  const newsRankMedian = ranks.length ? ranks.length % 2 ? ranks[middle] : (ranks[middle - 1] + ranks[middle]) / 2 : undefined;
  return {
    source: 'JMdict priority tags', lemmaCount: pairs.size, sampleSize, commonCount,
    ...(newsRankMedian !== undefined ? { newsRankMedian } : {}),
  };
}
