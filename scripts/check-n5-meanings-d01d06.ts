#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';
import { contentEntryTaskRevision } from './lib/content-entry-objectives.ts';
import { assertValidationCatalogFresh, validationCatalogPath } from './lib/content-validation-catalog.ts';

const root = process.cwd();
const evidenceDir = path.join(root, 'output/verification/c07-meanings-d01d06-20261024');
const lexiconPaths = [
  'src/content/lexicon/d01-katakana-usos.json',
  'src/content/lexicon/d02-demostrativos-existencia.json',
  'src/content/lexicon/d03-entorno-familia-personas.json',
  'src/content/lexicon/d04-adjetivos-descripcion-valoracion.json',
  'src/content/lexicon/d05-comida-compras-transaccion.json',
  'src/content/lexicon/d06-rutina-diaria-tiempo.json',
];

const reviewed = {
  'word.n5.d02.g2.09.soba': {
    before: 'cerca; junto a', positive: ['cerca', 'junto a'], negative: 'después de',
    reason: 'JMdict 1403830 sense 1 cubre proximidad espacial, cercano/junto a; se excluye sense 2, «as soon as/right after», ajeno a la unidad de ubicación. そばです es aislado y no fija la distancia exacta.',
  },
  'word.n5.d03.g2.08.ojiisan': {
    before: 'abuelo; señor mayor', positive: ['abuelo', 'señor mayor'], negative: 'abuela',
    reason: 'JMdict 1002320 separa grandfather de male senior-citizen/old man. おじいさんです no declara parentesco; abuelo y señor mayor corresponden a sus sentidos distintos.',
  },
  'word.n5.d03.g2.09.obaasan': {
    before: 'abuela; señora mayor', positive: ['abuela', 'señora mayor'], negative: 'abuelo',
    reason: 'JMdict 1002330 separa grandmother de old woman/female senior citizen. おばあさんです no declara parentesco; abuela y señora mayor corresponden a sus sentidos distintos.',
  },
  'word.n5.d03.g2.10.ojisan': {
    before: 'tío; señor adulto', positive: ['tío', 'señor'], negative: 'tía',
    reason: 'JMdict 2261490 sense 1 es uncle y sense 2 es old man/mister (vocativo). Sin referente familiar en おじさんです, «tío» y «señor» son respuestas españolas válidas; se descarta el homónimo zoológico sense 3.',
  },
  'word.n5.d03.g2.11.obasan': {
    before: 'tía; señora adulta', positive: ['tía', 'señora mayor'], negative: 'tío',
    reason: 'JMdict 2261500 sense 1 respalda aunt; 2261510 senses respalda old lady/ma’am. おばさんです no fija parentesco. La referencia anterior apuntaba solo a 2261510; ahora source enumera ambas y lexicalResolution declara 2261500 sense 1.',
  },
  'word.n5.d04.g2.09.kakkoii': {
    before: 'genial; atractivo/a', positive: ['atractivo/a', 'genial'], negative: 'abuelo',
    reason: 'JMdict 1577490 agrupa attractive/good-looking con stylish/cool. En la valoración aislada かっこいいです, «atractivo/a» describe apariencia y «genial» expresa elogio coloquial; ambas se usan en español.',
  },
  'word.n5.d05.gohan': {
    before: 'arroz cocido; comida', positive: ['arroz cocido', 'comida'], negative: 'grano de arroz',
    reason: 'JMdict 1270590 distingue cooked rice de meal. ご飯 sin contexto admite ambos; no se acepta «grano de arroz», que corresponde a 米.',
  },
};

async function readJson(relative) {
  return JSON.parse(await readFile(path.join(root, relative), 'utf8'));
}

async function readDirectory(relative) {
  const directory = path.join(root, relative);
  let names;
  try { names = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
  return Promise.all(names.filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(async entry => {
    const file = path.posix.join(relative, entry.name);
    return { file, data: await readJson(file) };
  }));
}

const tableFiles = await Promise.all(lexiconPaths.map(async file => ({ file, data: await readJson(file) })));
const tableByEntry = new Map<string, { entry: Record<string, any>; file: Record<string, any> }>(tableFiles.flatMap(({ data }) => data.entries.map(entry => [entry.id, { entry, file: data }])));
const candidates = tableFiles.flatMap(({ file, data }) => data.entries
  .filter(entry => Array.isArray(entry.acceptedMeaningsEs) && entry.acceptedMeaningsEs.length === 1 && entry.acceptedMeaningsEs[0].includes(';'))
  .map(entry => ({ file, id: entry.id, acceptedMeaningsEs: entry.acceptedMeaningsEs[0] })));
const candidateIds = Object.keys(reviewed);
assert.deepEqual(candidates.map(candidate => candidate.id).sort(), [], 'no deben quedar cadenas multiglosadas sin revisar en d01–d06');
assert.equal(tableByEntry.size > 0, true, 'se cargaron tablas léxicas');
assert.equal(candidateIds.length, 7, 'inventario original fijo de candidatas revisadas');

const catalogIndex = await readJson(validationCatalogPath);
const catalog = await assertValidationCatalogFresh(root, catalogIndex);
const [allLexicons, grammars, texts] = await Promise.all([
  readDirectory('src/content/lexicon'), readDirectory('src/content/grammar'), readDirectory('src/content/texts'),
]);
const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
let schema, session, runtime;
try {
  schema = await server.ssrLoadModule('/src/content/schema.ts');
  session = await server.ssrLoadModule('/src/course/session.ts');
  runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const selected = new Set(lexiconPaths);
  const issues = schema.validateContentBatchSet(allLexicons, grammars, catalog, texts, selected);
  assert.deepEqual(issues, [], `validación focal del esquema: ${JSON.stringify(issues)}`);

  const reportRows: Array<Record<string, any>> = [];
  for (const id of candidateIds) {
    const { entry } = tableByEntry.get(id) ?? {};
    assert.ok(entry, `${id}: entrada existente en las seis fuentes`);
    const audit = reviewed[id];
    assert.equal(audit.before.includes(';'), true, `${id}: era candidata con glosa única separada por punto y coma`);
    assert.deepEqual(entry.acceptedMeaningsEs, audit.positive, `${id}: variantes aprobadas semánticamente`);
    assert.equal(entry.meaningEs, audit.positive[0], `${id}: glosa principal coincide con primera alternativa`);
    assert.equal(entry.evidenceRevision, 2, `${id}: revisión de evidencia incrementada`);

    const lessonIndex = runtime.lessonIndexById.get(entry.lessonId);
    assert.notEqual(lessonIndex, undefined, `${id}: lección fuente disponible en catálogo runtime actual`);
    const task = {
      id: `content.${id}.meaning.isolated`, itemId: id, kind: 'meaning', mode: 'independent',
      objectiveId: `obj.${id}.lexical-meaning-retrieval`, evidenceRevision: contentEntryTaskRevision(entry.evidenceRevision),
    };
    const item = { id, form: entry.lemma, reading: entry.reading, meaning: entry.meaningEs, meanings: entry.acceptedMeaningsEs };
    for (const answer of audit.positive) {
      const result = session.recordAnswer({ ...session.freshSession(), lessonIndex, phase: 'practice', answer }, false, item, task);
      assert.equal(result.attempts.at(-1)?.outcome, 'correct', `${id}: respuesta válida «${answer}»`);
      assert.equal(result.attempts.at(-1)?.evidenceRevision, 2, `${id}: intento conserva evidenceRevision 2`);
      reportRows.push({ id, result: 'correct', answer, evidenceRevision: 2 });
    }
    const negative = session.recordAnswer({ ...session.freshSession(), lessonIndex, phase: 'practice', answer: audit.negative }, false, item, task);
    assert.equal(negative.attempts.at(-1)?.outcome, 'wrong', `${id}: contraste negativo «${audit.negative}»`);
    assert.equal(negative.attempts.at(-1)?.evidenceRevision, 2, `${id}: intento negativo conserva evidenceRevision 2`);
    reportRows.push({ id, result: 'wrong', answer: audit.negative, evidenceRevision: 2 });
  }

  const tableDigests = Object.fromEntries(await Promise.all(lexiconPaths.map(async file => [file, createHash('sha256').update(await readFile(path.join(root, file))).digest('hex')])));
  const modified = candidateIds.map(id => {
    const entry = tableByEntry.get(id)?.entry;
    assert.ok(entry, `${id}: entry ausente`);
    return {
      id, status: 'modificada', before: reviewed[id].before, after: entry.acceptedMeaningsEs,
      source: entry.source.lexicon, example: { ja: entry.examples[0]?.ja, es: entry.examples[0]?.es },
      reason: reviewed[id].reason,
    };
  });
  const unchanged: Array<Record<string, any>> = [];
  const report = {
    date: '2026-10-24', scope: lexiconPaths,
    counts: { candidates: candidateIds.length, modified: modified.length, unchanged: unchanged.length, remainingSingleStringSemicolonCandidates: candidates.length, positiveChecks: reportRows.filter(row => row.result === 'correct').length, negativeChecks: reportRows.filter(row => row.result === 'wrong').length },
    candidates: modified, unchanged, unchangedReason: 'Ninguna: las siete candidatas revisadas contenían al menos dos respuestas españolas válidas para el alcance aislado declarado.',
    schema: { result: 'passed', selectedFiles: lexiconPaths },
    sourceSha256: tableDigests, recordAnswer: reportRows,
    limits: ['JMdict local English glosses corroborate lexical distinctions; no human Japanese or Spanish review is claimed.', 'The generated persistent catalog and lesson payloads were not regenerated; their indexed snapshots may be obsolete until root integration.'],
  };
  await mkdir(evidenceDir, { recursive: true });
  await writeFile(path.join(evidenceDir, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(`C07 H01 d01–d06: ${candidateIds.length} candidatas, ${modified.length} modificadas, ${unchanged.length} sin cambio; esquema focal válido; recordAnswer ${reportRows.filter(row => row.result === 'correct').length} correctas/${reportRows.filter(row => row.result === 'wrong').length} negativas.`);
} finally {
  await server.close();
}
