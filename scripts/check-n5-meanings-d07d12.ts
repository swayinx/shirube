import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'output/verification/c07-meanings-d07d12-20261024');
const files = ['d07-desplazamientos-estaciones.json', 'd08-coordinacion-naturaleza.json', 'd09-forma-te.json',
  'd10-gustos-habilidades.json', 'd11-invitaciones-planes-motivos.json', 'd12-comparacion-lectura-integrada.json'];
const expected = new Map([
  ['word.n5.d07.ryokou', ['viaje', 'viajar']], ['word.n5.d07.okuru', ['acompañar', 'llevar', 'enviar']],
  ['word.n5.d08.g2.01.sakura', ['cerezo', 'flor de cerezo']], ['word.n5.d09.g2.04.migaku', ['pulir', 'cepillar']],
  ['word.n5.d09.shitsumon', ['pregunta', 'consulta']], ['word.n5.d09.g2.01.tsukeru', ['encender', 'poner']],
  ['word.n5.d11.shinpai', ['preocupación', 'preocuparse']], ['word.n5.d11.machi', ['pueblo', 'ciudad pequeña']],
  ['word.n5.d11.aku', ['quedar libre', 'quedar desocupado']],
]);
const source = new Map();
for (const file of files) {
  const data = JSON.parse(await readFile(path.join(root, 'src/content/lexicon', file), 'utf8'));
  assert.equal(data.level, 'N5');
  for (const entry of data.entries) source.set(entry.id, { file, entry });
}
const candidates = [...source.values()].filter(({ entry }) => expected.has(entry.id) || entry.acceptedMeaningsEs?.length === 1 && entry.acceptedMeaningsEs[0].includes(';'));
const inventory = candidates.map(({ file, entry }) => {
  const changed = expected.has(entry.id);
  if (changed) assert.deepEqual(entry.acceptedMeaningsEs, expected.get(entry.id));
  return { file, id: entry.id, lemma: entry.lemma, reading: entry.reading, original: entry.meaningEs,
    disposition: changed ? 'modified' : 'pending-individual-review', reason: changed
      ? 'Las alternativas son respuestas pedagógicas válidas en el sentido/contexto declarado; ahora son opciones independientes.'
      : 'Fuera de las nueve correcciones demostradas: falta decisión individual de sentido, contexto y variantes. No se acepta como revisada por este inventario.',
    source: entry.source?.lexicon ?? null };
});
assert.equal(inventory.filter(row => row.disposition === 'modified').length, expected.size);

const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const { lessons } = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const { freshSession, recordAnswer } = await server.ssrLoadModule('/src/course/session.ts');
  // The official schema validator is run separately with `npm run validate-content-batches -- --level N5`.

  const results: Array<Record<string, any>> = [];
  for (const [id, meanings] of expected) {
    const { entry } = source.get(id);
    const lessonIndex = lessons.findIndex(lesson => lesson.id === entry.lessonId);
    assert.notEqual(lessonIndex, -1, `${id}: course lesson absent from SSR catalog`);
    const task = { id: `meaning-test.${id}`, itemId: id, objectiveId: `obj.${id}.lexical-meaning-retrieval`, kind: 'meaning', mode: 'independent', evidenceRevision: entry.evidenceRevision };
    const item = { id, meaning: entry.meaningEs, meanings, forms: [entry.reading] };
    for (const answer of meanings) {
      const session = { ...freshSession(), started: true, phase: 'practice', lessonIndex, answer };
      const recorded = recordAnswer(session, false, item, task);
      assert.equal(recorded.attempts.at(-1).outcome, 'correct', `${id}: ${answer}`);
      assert.equal(recorded.attempts.at(-1).evidenceRevision, entry.evidenceRevision);
      results.push({ id, answer, outcome: recorded.attempts.at(-1).outcome, evidenceRevision: recorded.attempts.at(-1).evidenceRevision });
    }
    const bad = { ...freshSession(), started: true, phase: 'practice', lessonIndex, answer: 'xyz no relacionado' };
    assert.equal(recordAnswer(bad, false, item, task).attempts.at(-1).outcome, 'wrong', `${id}: negative control`);
    results.push({ id, answer: 'xyz no relacionado', outcome: 'wrong', evidenceRevision: entry.evidenceRevision });
  }
  const tsukeru = source.get('word.n5.d09.g2.01.tsukeru').entry;
  assert.equal(tsukeru.source.lexicon, 'JMdict:1495770');
  assert.equal(tsukeru.lexicalResolution.jmdictId, 1495770);
  assert.deepEqual(tsukeru.lexicalResolution.senseIds, ['1', '15']);
  assert.ok(!tsukeru.source.lexicon.includes('2100600'));
  const xml = gunzipSync(await readFile(path.join(root, 'docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz'))).toString('utf8');
  const entryStart = xml.indexOf('<ent_seq>1495770</ent_seq>');
  const entryEnd = xml.indexOf('</entry>', entryStart);
  const entryText = xml.slice(xml.lastIndexOf('<entry>', entryStart), entryEnd + '</entry>'.length);
  assert.match(entryText, /<keb>付ける<\/keb>/u);
  assert.match(entryText, /<reb>つける<\/reb>/u);
  assert.match(entryText, /<gloss>to attach<\/gloss>/u);
  assert.match(entryText, /<gloss>to turn on \(a light\)<\/gloss>/u);
  const oldStart = xml.indexOf('<ent_seq>2100600</ent_seq>');
  const oldEnd = xml.indexOf('</entry>', oldStart);
  const oldText = xml.slice(xml.lastIndexOf('<entry>', oldStart), oldEnd + '</entry>'.length);
  assert.match(oldText, /<gloss>to follow \(someone\)<\/gloss>/u);
  assert.doesNotMatch(oldText, /to turn on|to attach|to put/u);
  await mkdir(output, { recursive: true });
  await writeFile(path.join(output, 'jmdict-tsukeru.txt'), 'JMdict NG local snapshot (created 2026-10-11), CC BY-SA 4.0; docs/material/kanji/upstream/jmdict-ng/JMdict_e_NG.gz. Entry 1495770: 付ける / つける; sense 1 includes “to attach”, sense 15 “to turn on (a light)” (cross-reference 1610400 点ける). Entry 2100600 has 尾ける / 追ける / 尾行る and “to follow (someone)” / shadow / tail / stalk, not the taught meaning.\n');
  await writeFile(path.join(output, 'inventory.json'), JSON.stringify({ date: '2026-10-24', scope: files, candidateCount: candidates.length,
    modifiedCount: inventory.filter(row => row.disposition === 'modified').length, pendingCount: inventory.filter(row => row.disposition === 'pending-individual-review').length, rows: inventory }, null, 2) + '\n');
  await writeFile(path.join(output, 'ssr-results.json'), JSON.stringify({ checks: results, tsukeru: { oldJmdictId: 2100600, correctedJmdictId: 1495770, selectedSenseIds: ['1', '15'], evidence: 'jmdict-tsukeru.txt' } }, null, 2) + '\n');
  console.log(`C07 meanings D07–D12: ${candidates.length} candidates (${inventory.filter(row => row.disposition === 'modified').length} modified, ${inventory.filter(row => row.disposition === 'pending-individual-review').length} pending individual decisions); ${results.length} SSR answers.`);
} finally { await server.close(); }
