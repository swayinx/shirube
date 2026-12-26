#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allowedForms, excludedFormInfoTags, excludedSenseTags, isCommonPriority as priority, parseJmdictEntries } from './lexicon-jmdict.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const upstream = path.join(root, 'docs/material/kanji/upstream');
const archivePath = path.join(upstream, 'jmdict-ng/JMdict_e_NG.gz');
const outputArg = process.argv.find(arg => arg.startsWith('--output='))?.slice('--output='.length);
const output = outputArg ? path.resolve(outputArg) : path.join(root, 'src/content/lexicon-pool.generated.json');
const check = process.argv.includes('--check');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = await readFile(archivePath);
const sourceManifest = JSON.parse(await readFile(path.join(upstream, 'source-manifest.json'), 'utf8'));
assert.equal(sourceManifest.repository, 'https://github.com/evanclan/OpenJLPT', 'Repositorio OpenJLPT inesperado.');
assert.equal(sourceManifest.commit, '0d1d3410bec90bd4098a7c72de820543cb4f707c', 'Snapshot OpenJLPT distinto.');
const jmManifest = JSON.parse(await readFile(path.join(upstream, 'jmdict-ng/manifest.json'), 'utf8'));
assert.equal(sha256(archive), jmManifest.sha256, 'JMdict NG sha256 no coincide con el manifiesto local.');

const xml = gunzipSync(archive).toString('utf8');
const entries = parseJmdictEntries(xml);

const relationshipsPath = path.join(upstream, 'vocab/relationships.json');
const relationshipBytes = await readFile(relationshipsPath);
assert.equal(sha256(relationshipBytes), sourceManifest.local_sha256['vocab/relationships.json'], 'Snapshot local de OpenJLPT cambió.');
const relationships = JSON.parse(relationshipBytes.toString('utf8'));
const posForKanaPool = new Set(['adv', 'conj', 'vs', 'v1', 'v5aru', 'v5b', 'v5g', 'v5k', 'v5m', 'v5n', 'v5r', 'v5s', 'v5t', 'v5u', 'v5u-s', 'adj-i', 'adj-na', 'adj-no', 'adj-pn', 'adj-t']);
const inventory = JSON.parse(await readFile(path.join(root, 'docs/material/kanji/inventario.json'), 'utf8'));
const kanjiLevel = new Map<string, string>(
  Object.entries(inventory.characters ?? {}).flatMap(([level, rows]) =>
    (rows as Array<{ character: string }>).map(row => [row.character, level] as const)
  )
);
const orderedLevels = ['N4', 'N3', 'N2', 'N1'];
const levelRank = new Map<string, number>(orderedLevels.map((level, index) => [level, index]));
interface LexiconCandidate {
  word: string;
  reading: string;
  band: string;
  jmdictId: number;
  senseIds: string[];
  priorityTags: string[];
  priority: boolean;
  source: string;
}
const candidatesByKey = new Map<string, LexiconCandidate>();
const addCandidate = (word: string, reading: string, band: string, jmdictId: number, priorityTags: string[], senseIds: string[], source: string) => {
  if (!orderedLevels.includes(band)) return;
  const key = `${word}\0${reading}`;
  const current = candidatesByKey.get(key);
  const candidate: LexiconCandidate = { word, reading, band, jmdictId, senseIds, priorityTags, priority: priorityTags.some(priority), source };
  if (!current || (levelRank.get(band) ?? 99) < (levelRank.get(current.band) ?? 99)) candidatesByKey.set(key, candidate);
  else if (current.jmdictId === jmdictId) current.senseIds = [...new Set([...current.senseIds, ...senseIds])];
};

for (const row of relationships) {
  if (!orderedLevels.includes(row.level) || !Number.isSafeInteger(row.jmdict_id)) continue;
  const entry = entries.get(row.jmdict_id);
  if (!entry) continue;
  const form = allowedForms(entry).find(value => value.word === row.word && value.reading === row.reading);
  if (!form) continue;
  addCandidate(row.word, row.reading, row.level, row.jmdict_id, form.priorityTags, form.senseIds, 'openjlpt');
}

const kanjiCandidates = JSON.parse(await readFile(path.join(root, 'docs/material/kanji/jmdict-candidatos.json'), 'utf8'));
for (const row of Object.values(kanjiCandidates.candidateLinks ?? {}).flat() as Array<{ jmdictId: number; word: string; reading: string; level?: string; wordLevel?: string }>) {
  const entry = entries.get(row.jmdictId);
  if (!entry) continue;
  const form = allowedForms(entry).find(value => value.word === row.word && value.reading === row.reading);
  if (!form) continue;
  const level = row.level ?? row.wordLevel;
  if (level && orderedLevels.includes(level)) addCandidate(row.word, row.reading, level, row.jmdictId, form.priorityTags, form.senseIds, 'jmdict-candidatos');
}
for (const characterRow of kanjiCandidates.byCharacter ?? []) {
  const charLevel = kanjiLevel.get(characterRow.character) ?? characterRow.level;
  if (!orderedLevels.includes(charLevel)) continue;
  for (const row of characterRow.candidates ?? []) {
    const entry = entries.get(row.jmdictId);
    if (!entry) continue;
    const form = allowedForms(entry).find(value => value.word === row.word && value.reading === row.reading);
    if (!form) continue;
    const level = row.wordLevel && orderedLevels.includes(row.wordLevel) ? row.wordLevel : charLevel;
    addCandidate(row.word, row.reading, level, row.jmdictId, form.priorityTags, form.senseIds, 'jmdict-kanji');
  }
}

const nfValue = (tag: string): number | undefined => {
  const match = /^nf(\d{2})$/u.exec(tag);
  return match?.[1] ? Number(match[1]) : undefined;
};
const kanaPositionLevel = (tags: string[], senses: Array<{ pos: string[] }>): string | undefined => {
  const frequency = tags.map(nfValue).filter((n): n is number => Number.isInteger(n)).sort((a, b) => a - b)[0];
  if (tags.includes('ichi1') || (frequency !== undefined && frequency <= 20)) return 'N4';
  if (frequency !== undefined && frequency <= 30) return 'N3';
  if (frequency !== undefined && frequency <= 40) return 'N2';
  if (frequency !== undefined || tags.includes('news1')) return 'N1';
  const pos = new Set(senses.flatMap(sense => sense.pos));
  const matchedPos = [...pos].find(value => posForKanaPool.has(value));
  return matchedPos && tags.some(priority) ? 'N4' : undefined;
};
for (const [jmdictId, entry] of entries) {
  for (const form of allowedForms(entry)) {
    const priorityTags = form.priorityTags;
    if (!priorityTags.some(priority)) continue;
    const kanaOnly = !/\p{Script=Han}/u.test(form.word);
    const bandFromForm = [...new Set([...form.word].map(character => kanjiLevel.get(character)).filter((level): level is string => typeof level === 'string' && levelRank.has(level)))].sort((a, b) => (levelRank.get(b) ?? -1) - (levelRank.get(a) ?? -1))[0];
    const hasUnmappedHan = [...form.word].some(character => /\p{Script=Han}/u.test(character) && !kanjiLevel.has(character));
    // Candidate band only: an unmapped common graph must not make a valid word unresolvable.
    const band = kanaOnly ? kanaPositionLevel(priorityTags, form.senses) : bandFromForm ?? (hasUnmappedHan ? 'N1' : undefined);
    if (!band) continue;
    addCandidate(form.word, form.reading, band, jmdictId, priorityTags, form.senseIds, kanaOnly ? 'jmdict-kana-frequency' : 'jmdict-kanji-frequency');
  }
}
const candidates = [...candidatesByKey.values()];
const candidatesByBand = new Map(['N4', 'N3', 'N2', 'N1'].map(level => [level, candidates.filter(row => row.band === level).sort((a, b) => Number(b.priority) - Number(a.priority) || a.word.localeCompare(b.word, 'ja') || a.reading.localeCompare(b.reading, 'ja'))]));

const replacementWords = { '段': '階段', '腹': '空腹', '矢': '矢印' };
const kanjiWordOverrides = Object.entries(replacementWords).map(([character, word]) => {
  const row = relationships.find(value => value.word === word && Number.isSafeInteger(value.jmdict_id));
  assert(row && entries.has(row.jmdict_id), `Sustitución ${character}→${word} no está enlazada a JMdict NG.`);
  return { character, word, reading: row.reading, sourceBand: row.level, jmdictId: row.jmdict_id, reason: 'Ejemplo léxico contextual explícito; no presentar el carácter aislado como uso recomendado.' };
});
const result = {
  schema: 'shirube.lexicon-pool.v1',
  status: 'candidate',
  sources: [
    { id: 'openjlpt-vocab', file: 'docs/material/kanji/upstream/vocab/relationships.json', sha256: sha256(relationshipBytes), license: 'CC BY-SA 4.0' },
    { id: 'jmdict-ng', file: 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz', sha256: sha256(archive), license: jmManifest.license },
    { id: 'jmdict-kanji-candidates', file: 'docs/material/kanji/jmdict-candidatos.json', sha256: sha256(Buffer.from(JSON.stringify(kanjiCandidates))), license: 'Derived candidate links; meanings not copied.' },
  ],
  selection: { bands: ['N4', 'N3', 'N2', 'N1'], tagsPrioritized: ['ichi1', 'news1', 'nf01..nf48'], tagsExcluded: excludedSenseTags, excludedFormInfo: excludedFormInfoTags, atejiPolicy: 'exact-spelling-with-common-priority', unmappedCommonHanCandidateBand: 'N1 (heuristic; not official JLPT or teaching assignment)', candidateSources: ['OpenJLPT relationships', 'jmdict-candidatos.json', 'JMdict NG direct'], meaningsCopied: false, corpusSourcesUsed: [] },
  candidatesByBand: Object.fromEntries(candidatesByBand),
  kanjiWordOverrides,
};
const content = `${JSON.stringify(result, null, 2)}\n`;
if (check) {
  assert.equal(await readFile(output, 'utf8').catch(() => ''), content, 'Pool léxico ausente u obsoleto.');
} else {
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, content);
}
console.log(`Pool léxico ${check ? 'check' : 'built'}: ${[...candidatesByBand].map(([level, rows]) => `${level} ${rows.length}`).join(', ')}; sin glosas copiadas; reemplazos ${kanjiWordOverrides.map(value => `${value.character}→${value.word}`).join(', ')}.`);
