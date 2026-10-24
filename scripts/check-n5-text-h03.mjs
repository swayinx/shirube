#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const readBatch = async file => JSON.parse(await readFile(new URL(`../src/content/texts/${file}`, import.meta.url), 'utf8'));
const d02 = await readBatch('n5-d02.json');
const d06 = await readBatch('n5-d06.json');
const passage = (batch, id) => batch.passages.find(value => value.id === id);
const task = (value, id) => value.tasks.find(item => item.id === id);

const server = await createServer({ root: process.cwd(), configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const schema = await server.ssrLoadModule('/src/content/schema.ts');
  const generated = JSON.parse(await readFile(new URL('../src/content/validation-catalog.generated.json', import.meta.url), 'utf8'));
  const loadSource = async (dir, name) => ({
    file: `src/content/${dir}/${name}.json`,
    data: JSON.parse(await readFile(new URL(`../src/content/${dir}/${name}.json`, import.meta.url), 'utf8')),
  });
  const [lexicon02, lexicon06, grammar02, grammar06, text02, text06] = await Promise.all([
    loadSource('lexicon', 'd02-demostrativos-existencia'), loadSource('lexicon', 'd06-rutina-diaria-tiempo'),
    loadSource('grammar', 'd02-demostrativos-existencia'), loadSource('grammar', 'd06-rutina-diaria-tiempo'),
    loadSource('texts', 'n5-d02'), loadSource('texts', 'n5-d06'),
  ]);
  const texts = [text02, text06];
  const issues = schema.validateContentBatchSet(
    [lexicon02, lexicon06], [grammar02, grammar06], generated.catalog, texts,
    new Set(texts.map(({ file }) => file)),
  );
  assert.deepEqual(issues, [], `schema/contrato de texto inválido: ${JSON.stringify(issues)}`);
} finally {
  await server.close();
}

const room = passage(d02, 'text.n5.d02.reading.01');
assert.equal(room.body, 'かばんはつくえのしたです。ほんはつくえのうえです。いすはつくえのまえです。');
const roomInference = task(room, 'text.task.n5.d02.reading.01.2');
assert.match(roomInference.prompt, /二|dos/u);
assert.match(roomInference.modelAnswer, /かばんはつくえのした/u);
assert.match(roomInference.modelAnswer, /いすはつくえのまえ/u);
assert(roomInference.selfCheckCriteria.some(value => /bolso y la silla/u.test(value)));
assert.equal(roomInference.evidenceRevision, 2);

const window = passage(d02, 'text.n5.d02.reading.02');
assert.equal(window.body, 'へやのそとはにわです。まどのちかくにいすがあります。たなにはほんがあります。');
const nearWindow = task(window, 'text.task.n5.d02.reading.02.1');
assert.match(nearWindow.prompt, /ventana/u);
assert.equal(nearWindow.modelAnswer, 'まどのちかくにいすがあります。');
assert(nearWindow.selfCheckCriteria.some(value => value.includes('まどのちかくにいすがあります。')));
assert.equal(nearWindow.evidenceRevision, 2);
const bookLocation = task(window, 'text.task.n5.d02.reading.02.2');
assert.match(bookLocation.prompt, /libro/u);
assert.equal(bookLocation.modelAnswer, 'たなにはほんがあります。');
assert(bookLocation.selfCheckCriteria.some(value => value.includes('たなにはほんがあります。')));
assert.equal(bookLocation.evidenceRevision, 2);

const agenda = passage(d06, 'text.n5.d06.reading.02');
assert.equal(agenda.body, 'きょうはしゅくだいがあります。あしたはやすみです。せんしゅうもやすみでした。');
const today = task(agenda, 'text.task.n5.d06.reading.02.1');
assert.match(today.modelAnswer, /きょうはしゅくだいがあります/u);
const daysOff = task(agenda, 'text.task.n5.d06.reading.02.2');
assert.match(daysOff.prompt, /mañana/u);
assert.match(daysOff.prompt, /semana pasada/u);
assert.equal(daysOff.modelAnswer, 'あしたはやすみです。せんしゅうもやすみでした。');
assert(daysOff.selfCheckCriteria.some(value => value.includes('はやすみでした。')));
assert.equal(daysOff.evidenceRevision, 2);

for (const selected of [roomInference, nearWindow, bookLocation, daysOff]) {
  assert.equal(selected.kind, 'open-response');
  assert.equal(selected.mode, 'independent');
  assert(selected.rubricRef);
  assert.equal(selected.selfCheckCriteria.length, 3);
  assert.equal(selected.acceptedAnswers, undefined);
}

process.stdout.write('N5 AU04a-H03: modelos, preguntas, rúbricas, tiempos y contrato abierto coherentes.\n');
