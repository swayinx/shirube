#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { assertValidationCatalogFresh, validationCatalogPath } from './lib/content-validation-catalog.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });

const lexiconFixture = {
  schema: 1,
  domainId: 'fixture-lexicon',
  level: 'N5',
  unitId: 'ud.fixture.lexicon',
  unitTitle: 'Fixture',
  unitDescription: 'Fixture estructural del validador.',
  coverTone: 'vocabulary',
  editorialIds: ['TEST.1'],
  lessons: [{ id: 'lesson.fixture.lexicon.1', editorialId: 'TEST.1', title: 'Fixture', description: 'Fixture.', intro: 'Fixture.' }],
  entries: ['あ', 'い', 'あい', 'いい'].map((lemma, index) => ({
    id: `word.fixture.${index}`, lessonId: 'lesson.fixture.lexicon.1', lemma, reading: lemma, romaji: 'fixture',
    meaningEs: `sentido ${index}`, acceptedMeaningsEs: [`sentido ${index}`], pos: 'particle', level: 'N5', editorialIds: ['TEST.1'], kanji: [],
    prerequisiteItemIds: ['kana.a', ...(lemma.includes('い') ? ['kana.i'] : [])], registerBand: 'consenso-registros', contextNoteEs: 'Ejemplo de prueba.',
    examples: [{ id: `example.fixture.${index}`, ja: lemma, reading: lemma, segments: [lemma], es: `sentido ${index}` }],
    source: { lexicon: 'Fixture', url: 'https://example.org/source', accessedAt: '2026-10-19', examplesAuthor: 'Fixture' },
    license: { lexicon: 'Fixture-1.0', examples: 'Fixture-1.0' }, status: 'generado',
    review: { status: 'draft', note: 'Fixture sin revisión humana.' },
  })),
};
const grammarFixture = {
  schema: 1,
  domainId: 'fixture-lexicon',
  level: 'N5',
  unitId: 'ud.fixture.lexicon',
  patterns: [{
    id: 'pattern.fixture.a', lessonId: 'lesson.fixture.lexicon.1', editorialIds: ['TEST.1'], pattern: 'あ', reading: 'あ',
    functionEs: 'Fixture.', structure: 'Fixture.', level: 'N5', prerequisiteIds: ['word.fixture.0', 'kana.a'],
    explanationEs: ['Fixture.'], contrastNoteEs: 'Fixture.',
    examples: [{ id: 'example.pattern.fixture.a', ja: 'あ', reading: 'あ', segments: ['あ'], es: 'a' }],
    drills: [
      { id: 'drill.fixture.guided', mode: 'guided', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
      { id: 'drill.fixture.independent.1', mode: 'independent', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
      { id: 'drill.fixture.independent.2', mode: 'independent', kind: 'short-answer', modality: 'written-production', dimension: 'written-structure-retrieval', prompt: 'Fixture.', stimulus: 'Fixture.', responseSpec: { language: 'ja', system: 'hiragana', input: 'keyboard' }, acceptedAnswers: ['あ'] },
    ],
    source: { reference: 'Fixture', accessedAt: '2026-10-19', author: 'Fixture' }, license: 'Fixture-1.0', status: 'generado',
    review: { status: 'draft', note: 'Fixture sin revisión humana.' },
  }],
};

function runFixtureChecks(validateContentBatchSet, catalog) {
  const lexFile = { file: 'src/content/lexicon/fixture-lexicon.json', data: lexiconFixture };
  const grammarFile = { file: 'src/content/grammar/fixture-lexicon.json', data: grammarFixture };
  const valid = validateContentBatchSet([lexFile], [grammarFile], catalog);
  assert.deepEqual(valid, [], `fixture positiva: ${JSON.stringify(valid)}`);

  const invalidSchema = structuredClone(lexiconFixture);
  invalidSchema.schema = 2;
  const malformed = validateContentBatchSet([{ ...lexFile, data: invalidSchema }], [grammarFile], catalog);
  assert(malformed.some(error => error.file === lexFile.file && error.path === '$.schema'), 'la fixture negativa debe señalar archivo y campo');

  const missingReference = structuredClone(lexiconFixture);
  missingReference.entries[0].prerequisiteItemIds = ['word.fixture.missing'];
  const unresolved = validateContentBatchSet([{ ...lexFile, data: missingReference }], [grammarFile], catalog);
  assert(unresolved.some(error => error.file === lexFile.file && error.path.endsWith('.prerequisiteItemIds') && error.message.includes('desconocido')), 'la fixture negativa debe rechazar referencias desconocidas');

  const cyclicGrammar = structuredClone(grammarFixture);
  cyclicGrammar.patterns[0].prerequisiteIds.push('pattern.fixture.a');
  const cyclic = validateContentBatchSet([lexFile], [{ ...grammarFile, data: cyclicGrammar }], catalog);
  assert(cyclic.some(error => error.message.includes('ciclo detectado')), 'la fixture negativa debe rechazar ciclos');
  const aliasCatalog = {
    ...catalog,
    items: [...catalog.items, { id: 'word.fixture.canonical', form: 'あ', reading: 'あ' }],
    canonicalObjectives: [...(catalog.canonicalObjectives ?? []),
      {id:'obj.fixture.canonical.meaning',itemId:'word.fixture.canonical',dimension:'lexical-meaning-retrieval',modality:'reading'},
      {id:'obj.fixture.canonical.form',itemId:'word.fixture.canonical',dimension:'written-form-production',modality:'written-production'}],
  };
  const aliasLexicon: Record<string, any> = structuredClone(lexiconFixture);
  aliasLexicon.entries.push({ ...aliasLexicon.entries[0], id: 'word.fixture.alias', reusesCanonicalItemId: 'word.fixture.canonical', examples: [{ ...aliasLexicon.entries[0].examples[0], id: 'example.fixture.alias' }] });
  const aliasGrammar = structuredClone(grammarFixture);
  aliasGrammar.patterns[0].prerequisiteIds[0] = 'word.fixture.canonical';
  const aliasResult = validateContentBatchSet(
    [{ ...lexFile, data: aliasLexicon }],
    [{ ...grammarFile, data: aliasGrammar }],
    aliasCatalog,
  );
  assert.deepEqual(aliasResult, [], `fixture de alias canónico: ${JSON.stringify(aliasResult)}`);

  const selectedPath = 'src/content/lexicon/fixture-lexicon.json';
  const externalPath = 'src/content/lexicon/fixture-external.json';
  const externalBatch = structuredClone(lexiconFixture);
  externalBatch.domainId = 'fixture-external';
  externalBatch.unitId = 'ud.fixture.external';
  externalBatch.lessons[0].id = 'lesson.fixture.external.1';
  for (const [index, entry] of externalBatch.entries.entries()) {
    entry.id = `word.fixture.external.${index}`;
    entry.lessonId = externalBatch.lessons[0].id;
    entry.examples[0].id = `example.fixture.external.${index}`;
  }
  const external = { file: externalPath, data: externalBatch };
  const externalGrammar = { file: 'src/content/grammar/fixture-external.json', data: { ...structuredClone(grammarFixture), domainId: 'fixture-external', unitId: 'ud.fixture.external', patterns: [] } };
  const selectedGrammar = new Set(['src/content/grammar/fixture-lexicon.json']);
  const selected = new Set([selectedPath, ...selectedGrammar]);
  const externalReference = structuredClone(lexiconFixture);
  externalReference.entries[0].prerequisiteItemIds = ['word.fixture.external.0', 'kana.a'];
  const resolved = validateContentBatchSet([external, { ...lexFile, data: externalReference }], [grammarFile, externalGrammar], catalog, [], selected);
  assert.deepEqual(resolved, [], `la referencia externa debe resolverse: ${JSON.stringify(resolved)}`);

  const unrelatedInvalid = { ...external, data: { ...externalBatch, schema: 99 } };
  const unrelatedIntegralIssues = validateContentBatchSet([unrelatedInvalid, lexFile], [grammarFile], catalog);
  assert(unrelatedIntegralIssues.some(error => error.file === externalPath && error.path === '$.schema'), 'la validación integral debe conservar errores fuera del foco');
  assert.deepEqual(validateContentBatchSet([unrelatedInvalid, lexFile], [grammarFile], catalog, [], selected), [], 'la selección focal no debe validar filas no seleccionadas');
  const unknown = structuredClone(lexiconFixture);
  unknown.entries[0].prerequisiteItemIds = ['word.fixture.absent'];
  const unknownIssues = validateContentBatchSet([{ ...lexFile, data: unknown }], [grammarFile], catalog, [], selected);
  assert(unknownIssues.some(error => error.message.includes('prerrequisito desconocido')), 'la selección focal debe detectar refs desconocidas');

  const crossCycle = structuredClone(lexiconFixture);
  crossCycle.entries[0].prerequisiteItemIds = ['word.fixture.external.0', 'kana.a'];
  const externalCycle = structuredClone(externalBatch);
  externalCycle.entries[0].prerequisiteItemIds = ['word.fixture.0', 'kana.a'];
  const cycleIssues = validateContentBatchSet([{ ...external, data: externalCycle }, { ...lexFile, data: crossCycle }], [grammarFile, externalGrammar], catalog, [], selected);
  assert(cycleIssues.some(error => error.message.includes('ciclo detectado')), 'la selección focal debe conservar ciclos relacionados entre dominios');

  const downstream = structuredClone(lexiconFixture);
  downstream.entries[0].prerequisiteItemIds = ['word.fixture.external.0', 'kana.a'];
  const upstreamCycle = structuredClone(externalBatch);
  upstreamCycle.entries[0].prerequisiteItemIds = ['word.fixture.external.0', 'kana.a'];
  const upstreamIssues = validateContentBatchSet([{ ...external, data: upstreamCycle }, { ...lexFile, data: downstream }], [grammarFile, externalGrammar], catalog, [], selected);
  assert(upstreamIssues.some(error => error.file === selectedPath && error.message.includes('ciclo detectado')), 'un ciclo en una dependencia externa debe bloquear la fila seleccionada que depende de él');

  const duplicate = structuredClone(externalBatch);
  duplicate.entries[0].id = 'word.fixture.0';
  const duplicateIssues = validateContentBatchSet([lexFile, { ...external, data: duplicate }], [grammarFile, externalGrammar], catalog, [], selected);
  assert(duplicateIssues.some(error => error.message.includes('ID duplicado')), 'la selección focal debe informar duplicados globales relevantes');
  process.stdout.write('Fixtures: integral compatible; focal resuelve refs externas, detecta desconocidas, ciclos relacionados y duplicados, e ignora filas no seleccionadas.\n');
}

async function readBatchDirectory(directory) {
  let names;
  try {
    names = await readdir(path.join(root, directory), { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { files: [], parseIssues: [] };
    throw error;
  }
  const files: Array<{ file: string; data: Record<string, any> }> = [];
  const parseIssues: Array<{ file: string; path: string; message: string }> = [];
  for (const entry of names.filter(item => item.isFile() && item.name.endsWith('.json')).sort((a, b) => a.name.localeCompare(b.name))) {
    const relative = path.posix.join(directory, entry.name);
    try {
      files.push({ file: relative, data: JSON.parse(await readFile(path.join(root, directory, entry.name), 'utf8')) });
    } catch (error) {
      if (error instanceof SyntaxError) parseIssues.push({ file: relative, path: '$', message: `JSON inválido: ${error.message}` });
      else throw error;
    }
  }
  return { files, parseIssues };
}

function option(name: string, allowed?: Set<string>) {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const value = process.argv[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${name} requiere un valor.`);
  if (allowed && !allowed.has(value)) throw new Error(`${name}: valor desconocido ${value}.`);
  return value;
}

try {
  const schema = await server.ssrLoadModule('/src/content/schema.ts');
  const indexText = await readFile(path.join(root, validationCatalogPath), 'utf8').catch(error => {
    if (error.code === 'ENOENT') throw new Error(`${validationCatalogPath}: índice ausente; ejecuta npm run generate:validation-catalog.`);
    throw error;
  });
  const catalog = await assertValidationCatalogFresh(root, JSON.parse(indexText));

  runFixtureChecks(schema.validateContentBatchSet, catalog);
  const domain = option('--domain');
  const level = option('--level', new Set(['F', 'N5', 'N4', 'N3', 'N2', 'N1']));
  const [lexicon, grammar, texts] = await Promise.all([
    readBatchDirectory('src/content/lexicon'),
    readBatchDirectory('src/content/grammar'),
    readBatchDirectory('src/content/texts'),
  ]);
  const keep = ({ data }) => (!domain || data.domainId === domain) && (!level || data.level === level);
  const lexiconFiles = lexicon.files.filter(keep), grammarFiles = grammar.files.filter(keep), textFiles = texts.files.filter(keep);
  const selectedFiles = new Set([...lexiconFiles, ...grammarFiles, ...textFiles].map(({ file }) => file));
  const issues = [
    ...lexicon.parseIssues,
    ...grammar.parseIssues,
    ...texts.parseIssues,
    ...schema.validateContentBatchSet(lexicon.files, grammar.files, catalog, texts.files, selectedFiles),
  ];
  if ((domain || level) && selectedFiles.size === 0) {
    issues.push({ file: 'src/content', path: '$selection', message: `el filtro explícito no coincide con tablas JSON parseables (0 léxicas, 0 gramaticales, 0 de textos)${domain ? `; dominio ${domain}` : ''}${level ? `; nivel ${level}` : ''}` });
  }
  if (issues.length) {
    for (const error of issues) process.stderr.write(`${error.file}:${error.path}: ${error.message}\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`Tablas válidas: ${lexiconFiles.length} léxicas, ${grammarFiles.length} gramaticales, ${textFiles.length} de textos${domain ? `; dominio ${domain}` : ''}${level ? `; nivel ${level}` : ''}.\n`);
  }
} catch (error) {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exitCode = 1;
} finally {
  await server.close();
}
