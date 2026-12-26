import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Mechanical dictionary anchors only. Selecting a Spanish sense remains editorial review.
export function anchorLexiconSources(tables, candidates) {
  const pairs = new Map();
  for (const candidate of candidates) {
    const key = `${candidate.word}\0${candidate.reading}`;
    pairs.set(key, [...(pairs.get(key) ?? []), candidate]);
  }
  const levels = new Set(['N4', 'N3', 'N2', 'N1']);
  const canonicalIds = new Set(tables.filter(({ data }) => levels.has(data.level))
    .flatMap(({ data }) => data.entries.map(entry => entry.reusesCanonicalItemId).filter(Boolean)));
  const changes: Array<Record<string, any>> = [], unresolved: Array<Record<string, any>> = [];
  const updated = tables.map(({ file, data }) => ({ file, data: { ...data, entries: data.entries.map(entry => {
    if (!levels.has(data.level) && !canonicalIds.has(entry.id) || entry.lexicalResolution) return entry;
    const matches = pairs.get(`${entry.lemma}\0${entry.reading}`) ?? [];
    const sourceId = entry.source?.lexicon?.match(/\b(\d{6,})\b/u)?.[1];
    const candidate = matches.length === 1 ? matches[0] : undefined;
    if (!candidate || sourceId && Number(sourceId) !== candidate.jmdictId) {
      unresolved.push({ file, id: entry.id, lemma: entry.lemma, reading: entry.reading,
        reason: !candidate ? 'pair-not-unique-in-pool' : 'source-jmdict-id-mismatch', sourceId, candidateId: candidate?.jmdictId });
      return entry;
    }
    changes.push({ file, id: entry.id, jmdictId: candidate.jmdictId });
    return { ...entry, lexicalResolution: { decisionId: `lexical.${entry.id}`, jmdictId: candidate.jmdictId, senseIds: [...candidate.senseIds] } };
  }) } }));
  return { updated, changes, unresolved };
}

async function main() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const write = process.argv.slice(2).includes('--write');
  if (process.argv.slice(2).some(arg => arg !== '--write')) throw new Error('Uso: node scripts/anchor-lexicon-sources.ts [--write]');
  const directory = path.join(root, 'src/content/lexicon');
  const tables = await Promise.all((await readdir(directory)).filter(name => name.endsWith('.json')).sort()
    .map(async file => ({ file, data: JSON.parse(await readFile(path.join(directory, file), 'utf8')) })));
  const pool = JSON.parse(await readFile(path.join(root, 'src/content/lexicon-pool.generated.json'), 'utf8'));
  const result = anchorLexiconSources(tables, Object.values(pool.candidatesByBand).flat());
  if (write) {
    const changedFiles = new Set(result.changes.map(change => change.file));
    for (const { file, data } of result.updated) if (changedFiles.has(file)) await writeFile(path.join(directory, file), JSON.stringify(data, null, 2) + '\n');
  }
  console.log(JSON.stringify({ mode: write ? 'written' : 'proposal', scope: 'dictionary pair and eligible senses; Spanish meaning unreviewed',
    changedCount: result.changes.length, files: [...new Set(result.changes.map(change => change.file))], unresolved: result.unresolved }, null, 2));
  if (result.unresolved.length) process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
