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
const entries = new Map();
for (const [, block] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gu)) {
  const jmdictId = Number(text(block, 'ent_seq'));
  if (!Number.isSafeInteger(jmdictId)) continue;
  const kanji = [...block.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/gu)].map(([, value]) => ({ word: text(value, 'keb'), tags: tags(value, 'ke_pri') })).filter(value => value.word);
  const readings = [...block.matchAll(/<r_ele>([\s\S]*?)<\/r_ele>/gu)].map(([, value]) => ({ reading: text(value, 'reb'), restrictions: tags(value, 're_restr'), tags: tags(value, 're_pri') })).filter(value => value.reading);
  entries.set(jmdictId, { kanji, readings, tags: tags(block, 'misc') });
}

const relationshipsPath = path.join(upstream, 'vocab/relationships.json');
const relationshipBytes = await readFile(relationshipsPath);
assert.equal(sha256(relationshipBytes), sourceManifest.local_sha256['vocab/relationships.json'], 'Snapshot local de OpenJLPT cambió.');
const relationships = JSON.parse(relationshipBytes);
const priority = tag => ['ichi1', 'news1'].includes(tag) || /^nf(?:0[1-9]|[1-3][0-9]|4[0-8])$/u.test(tag);
const excluded = new Set(['name', 'arch', 'obs']);
const candidates = [];
const byKey = new Set();
for (const row of relationships) {
  if (!['N4', 'N3', 'N2', 'N1'].includes(row.level) || !Number.isSafeInteger(row.jmdict_id)) continue;
  const entry = entries.get(row.jmdict_id);
  if (!entry) continue;
  for (const written of entry.kanji.filter(value => value.word === row.word)) for (const spoken of entry.readings.filter(value => value.reading === row.reading && (!value.restrictions.length || value.restrictions.includes(row.word)))) {
    const priorityTags = [...new Set([...written.tags, ...spoken.tags])].sort();
    if (entry.tags.some(tag => excluded.has(tag))) continue;
    const key = `${row.word}\0${row.reading}\0${row.level}`;
    if (byKey.has(key)) continue;
    byKey.add(key);
    candidates.push({ word: row.word, reading: row.reading, band: row.level, jmdictId: row.jmdict_id, priorityTags, priority: priorityTags.some(priority) });
  }
}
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
  ],
  selection: { bands: ['N4', 'N3', 'N2', 'N1'], tagsPrioritized: ['ichi1', 'news1', 'nf01..nf48'], tagsExcluded: ['name', 'arch', 'obs'], meaningsCopied: false, corpusSourcesUsed: [] },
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
