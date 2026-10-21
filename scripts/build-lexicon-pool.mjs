#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const upstream = path.join(root, 'docs/material/kanji/upstream');
const archivePath = path.join(upstream, 'jmdict-ng/JMdict_e_NG.gz');
const output = path.join(root, 'src/content/lexicon-pool.generated.json');
const check = process.argv.includes('--check');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const archive = await readFile(archivePath);
const sourceManifest = JSON.parse(await readFile(path.join(upstream, 'source-manifest.json'), 'utf8'));
assert.equal(sourceManifest.repository, 'https://github.com/evanclan/OpenJLPT', 'Repositorio OpenJLPT inesperado.');
assert.equal(sourceManifest.commit, '0d1d3410bec90bd4098a7c72de820543cb4f707c', 'Snapshot OpenJLPT distinto.');
const jmManifest = JSON.parse(await readFile(path.join(upstream, 'jmdict-ng/manifest.json'), 'utf8'));
assert.equal(sha256(archive), jmManifest.sha256, 'JMdict NG sha256 no coincide con el manifiesto local.');

const xml = gunzipSync(archive).toString('utf8');
const text = (block, tag) => block.match(new RegExp(`<${tag}>([^<]+)</${tag}>`, 'u'))?.[1];
const tags = (block, tag) => [...block.matchAll(new RegExp(`<${tag}>([^<]+)</${tag}>`, 'gu'))].map(match => match[1]);
const blocks = (block, tag) => [...block.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'gu'))].map(match => match[1]);
const entries = new Map();
for (const [, block] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
  const jmdictId = Number(text(block, 'ent_seq'));
  if (!Number.isSafeInteger(jmdictId)) continue;
  const kanji = blocks(block, 'k_ele').map(value => ({ word: text(value, 'keb'), tags: tags(value, 'ke_pri'), info: tags(value, 'ke_inf') })).filter(value => value.word);
  const readings = blocks(block, 'r_ele').map(value => ({ reading: text(value, 'reb'), restrictions: tags(value, 're_restr'), tags: tags(value, 're_pri'), info: tags(value, 're_inf') })).filter(value => value.reading);
  const senses = blocks(block, 'sense').map(value => ({ tags: tags(value, 'misc'), pos: tags(value, 'pos'), restrictedKanji: tags(value, 'stagk'), restrictedReadings: tags(value, 'stagr') }));
  entries.set(jmdictId, { kanji, readings, senses });
}

const relationshipsPath = path.join(upstream, 'vocab/relationships.json');
const relationshipBytes = await readFile(relationshipsPath);
assert.equal(sha256(relationshipBytes), sourceManifest.local_sha256['vocab/relationships.json'], 'Snapshot local de OpenJLPT cambió.');
const relationships = JSON.parse(relationshipBytes);
const priority = tag => ['ichi1', 'news1'].includes(tag) || /^nf(?:0[1-9]|[1-3][0-9]|4[0-8])$/u.test(tag);
const excluded = new Set(['arch', 'obs', 'obsc', 'vulg', 'derog', 'sl', 'm-sl', 'rare']);
const excludedFormInfo = new Set(['ateji', 'rK', 'oK', 'ok', 'ik', 'iK']);
const posForKanaPool = new Set(['adv', 'conj', 'vs', 'v1', 'v5aru', 'v5b', 'v5g', 'v5k', 'v5m', 'v5n', 'v5r', 'v5s', 'v5t', 'v5u', 'v5u-s', 'adj-i', 'adj-na', 'adj-no', 'adj-pn', 'adj-t']);
const inventory = JSON.parse(await readFile(path.join(root, 'docs/material/kanji/inventario.json'), 'utf8'));
const kanjiLevel = new Map(Object.entries(inventory.characters ?? {}).flatMap(([level, rows]) => rows.map(row => [row.character, level])));
const orderedLevels = ['N4', 'N3', 'N2', 'N1'];
const levelRank = new Map(orderedLevels.map((level, index) => [level, index]));
const candidatesByKey = new Map();
const usableSense = entry => {
  const firstCommon = entry.senses.find(sense => !sense.pos.some(pos => /(?:name|surname|company|place-name)/u.test(pos)));
  return firstCommon && !firstCommon.tags.some(tag => excluded.has(tag));
};
const priorityTagsFor = entry => [...new Set([...entry.kanji.flatMap(row => row.tags), ...entry.readings.flatMap(row => row.tags)])].sort();
const allowedForms = entry => {
  const kanjiForms = entry.kanji.filter(row => !row.info.some(tag => excludedFormInfo.has(tag))).map(row => row.word);
  const readings = entry.readings.filter(row => !row.info.some(tag => excludedFormInfo.has(tag)));
  return readings.flatMap(spoken => {
    const applicable = entry.senses.some(sense => (!sense.restrictedReadings.length || sense.restrictedReadings.includes(spoken.reading))
      && (!sense.restrictedKanji.length || sense.restrictedKanji.some(word => kanjiForms.includes(word))));
    if (!applicable) return [];
    const matchingKanji = kanjiForms.filter(word => !spoken.restrictions.length || spoken.restrictions.includes(word));
    return matchingKanji.length ? matchingKanji.map(word => ({ word, reading: spoken.reading })) : [{ word: spoken.reading, reading: spoken.reading }];
  });
};
const addCandidate = (word, reading, band, jmdictId, priorityTags, source) => {
  if (!orderedLevels.includes(band)) return;
  const key = `${word}\0${reading}`;
  const current = candidatesByKey.get(key);
  const candidate = { word, reading, band, jmdictId, priorityTags, priority: priorityTags.some(priority), source };
  if (!current || levelRank.get(band) < levelRank.get(current.band)) candidatesByKey.set(key, candidate);
};

for (const row of relationships) {
  if (!orderedLevels.includes(row.level) || !Number.isSafeInteger(row.jmdict_id)) continue;
  const entry = entries.get(row.jmdict_id);
  if (!entry || !usableSense(entry)) continue;
  const forms = allowedForms(entry).filter(form => form.word === row.word && form.reading === row.reading);
  if (!forms.length) continue;
  addCandidate(row.word, row.reading, row.level, row.jmdict_id, priorityTagsFor(entry), 'openjlpt');
}

const kanjiCandidates = JSON.parse(await readFile(path.join(root, 'docs/material/kanji/jmdict-candidatos.json'), 'utf8'));
for (const row of Object.values(kanjiCandidates.candidateLinks ?? {}).flat()) {
  const entry = entries.get(row.jmdictId);
  if (!entry || !usableSense(entry) || !allowedForms(entry).some(form => form.word === row.word && form.reading === row.reading)) continue;
  const level = row.level ?? row.wordLevel;
  if (orderedLevels.includes(level)) addCandidate(row.word, row.reading, level, row.jmdictId, row.priorityTags ?? priorityTagsFor(entry), 'jmdict-candidatos');
}
for (const characterRow of kanjiCandidates.byCharacter ?? []) {
  const charLevel = kanjiLevel.get(characterRow.character) ?? characterRow.level;
  if (!orderedLevels.includes(charLevel)) continue;
  for (const row of characterRow.candidates ?? []) {
    const entry = entries.get(row.jmdictId);
    if (!entry || !usableSense(entry) || !allowedForms(entry).some(form => form.word === row.word && form.reading === row.reading)) continue;
    const level = row.wordLevel && orderedLevels.includes(row.wordLevel) ? row.wordLevel : charLevel;
    addCandidate(row.word, row.reading, level, row.jmdictId, row.priorityTags ?? priorityTagsFor(entry), 'jmdict-kanji');
  }
}

const nfValue = tag => /^nf(\d{2})$/u.exec(tag)?.[1] ? Number(/^nf(\d{2})$/u.exec(tag)[1]) : undefined;
const kanaPositionLevel = (tags, senses) => {
  const frequency = tags.map(nfValue).filter(Number.isInteger).sort((a, b) => a - b)[0];
  if (tags.includes('ichi1') || frequency !== undefined && frequency <= 20) return 'N4';
  if (frequency !== undefined && frequency <= 30) return 'N3';
  if (frequency !== undefined && frequency <= 40) return 'N2';
  if (frequency !== undefined || tags.includes('news1')) return 'N1';
  const pos = new Set(senses.flatMap(sense => sense.pos));
  return posForKanaPool.has([...pos].find(value => posForKanaPool.has(value))) && tags.some(priority) ? 'N4' : undefined;
};
for (const [jmdictId, entry] of entries) {
  if (!usableSense(entry)) continue;
  const priorityTags = priorityTagsFor(entry);
  if (!priorityTags.some(priority)) continue;
  const bandFromKanji = [...new Set(entry.kanji.flatMap(row => [...row.word]).map(character => kanjiLevel.get(character)).filter(level => levelRank.has(level)))].sort((a, b) => levelRank.get(b) - levelRank.get(a))[0];
  for (const form of allowedForms(entry)) {
    const kanaOnly = !/\p{Script=Han}/u.test(form.word);
    const band = kanaOnly ? kanaPositionLevel(priorityTags, entry.senses) : bandFromKanji;
    if (!band) continue;
    addCandidate(form.word, form.reading, band, jmdictId, priorityTags, kanaOnly ? 'jmdict-kana-frequency' : 'jmdict-kanji-frequency');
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
  selection: { bands: ['N4', 'N3', 'N2', 'N1'], tagsPrioritized: ['ichi1', 'news1', 'nf01..nf48'], tagsExcluded: [...excluded], excludedFormInfo: [...excludedFormInfo], candidateSources: ['OpenJLPT relationships', 'jmdict-candidatos.json', 'JMdict NG direct'], meaningsCopied: false, corpusSourcesUsed: [] },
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
console.log(`Pool léxico ${check ? 'check' : 'built'}: ${[...candidatesByBand].map(([level, rows]) => `${level} ${rows.length}`).join(', ')}; sin sentidos copiados; reemplazos ${kanjiWordOverrides.map(value => `${value.character}→${value.word}`).join(', ')}.`);
