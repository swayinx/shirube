import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildAudioModelInventory } from '../scripts/lib/audio-model-inventory.mjs';

const read = async path => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));

describe('inventario de modelos de audio derivados de las tablas fuente', () => {
  it('conserva ejemplos sin referencia, deduplica lemas canónicos y mantiene ejemplos contextuales de aliases', async () => {
    const lexicon = await read('src/content/lexicon/d01-katakana-usos.json');
    const aliases = await read('src/content/lexicon/d07-desplazamientos-estaciones.json');
    const entry = lexicon.entries.find(value => value.id === 'word.n5.d01.basu');
    const alias = aliases.entries.find(value => value.reusesCanonicalItemId === entry.id);
    const inventory = buildAudioModelInventory({
      lexiconTables: [
        { ...lexicon, sourcePath: 'src/content/lexicon/d01-katakana-usos.json', entries: [
          { ...entry, examples: [...entry.examples, { id: 'ex.fixture.no-ref', ja: 'バスです。', reading: 'ばすです。' }] },
        ] },
        { ...aliases, sourcePath: 'src/content/lexicon/d07-desplazamientos-estaciones.json', entries: [alias] },
      ],
      existingFiles: new Set(),
    });

    expect(inventory.slots.filter(slot => slot.id === `lemma:${entry.id}`)).toHaveLength(1);
    expect(inventory.slots.find(slot => slot.id === 'example:ex.fixture.no-ref')).toMatchObject({
      expected: true, status: 'missing-reference', source: 'src/content/lexicon/d01-katakana-usos.json',
    });
    expect(inventory.slots.filter(slot => slot.category === 'examples')).toHaveLength(3);
    expect(inventory.slots.some(slot => slot.sourceId === alias.examples[0].id)).toBe(true);
  });

  it('excluye candidatos, conserva planned como no disponible y detecta archivo available ausente', async () => {
    const lexicon = await read('src/content/lexicon/d01-katakana-usos.json');
    const entry = lexicon.entries.find(value => value.id === 'word.n5.d01.basu');
    const inventory = buildAudioModelInventory({
      lexiconTables: [{ ...lexicon, sourcePath: 'src/content/lexicon/d01-katakana-usos.json', entries: [
        { ...entry, audioRef: 'planned.ref', examples: [] },
        { ...entry, id: 'word.n5.fixture.missing-asset', audioRef: 'available.ref', examples: [] },
        { ...entry, id: 'word.n5.fixture.available', audioRef: 'exists.ref', examples: [] },
        { ...entry, id: 'candidate.jmdict.fixture', audioRef: 'available.ref', candidate: true, examples: [] },
      ] }],
      mediaResources: [
        { id: 'planned.ref', kind: 'audio', status: 'planned', plannedReason: 'Síntesis pendiente.' },
        { id: 'available.ref', kind: 'audio', status: 'available', file: 'public/course-audio/missing.ogg' },
        { id: 'exists.ref', kind: 'audio', status: 'available', file: 'public/course-audio/exists.ogg' },
      ],
      existingFiles: new Set(['public/course-audio/exists.ogg']),
    });

    expect(inventory.slots.map(slot => slot.sourceId)).toEqual([entry.id, 'word.n5.fixture.missing-asset', 'word.n5.fixture.available']);
    expect(inventory.slots[0].status).toBe('planned');
    expect(inventory.slots[0].expected).toBe(true);
    expect(inventory.slots[1].status).toBe('missing-asset');
    expect(inventory.slots[2].status).toBe('available');
    expect(inventory.summary.lemmas.N5).toMatchObject({ expected: 3, available: 1, planned: 1, missingAsset: 1 });
  });

  it('enumera cada turno aunque falte referencia y registra exención explícita para body de lectura', async () => {
    const grammar = await read('src/content/grammar/d01-katakana-usos.json');
    const texts = await read('src/content/texts/n4-d01-normas-peticiones.json');
    const listening = texts.passages.find(passage => passage.kind === 'listening');
    const reading = texts.passages.find(passage => passage.kind === 'reading');
    const inventory = buildAudioModelInventory({
      grammarTables: [{ ...grammar, sourcePath: 'src/content/grammar/d01-katakana-usos.json', patterns: [
        { ...grammar.patterns[0], examples: [...grammar.patterns[0].examples, { id: 'ex.grammar.no-ref', ja: 'スーパーです。', reading: 'すーぱーです。' }] },
      ] }],
      textTables: [{
        ...texts, sourcePath: 'src/content/texts/n4-d01-normas-peticiones.json',
        passages: [
          { ...listening, turns: [{ transcript: '聞きます。' }, { id: 'stable.turn', transcript: '答えます。', audioRef: 'planned.turn' }] },
          { ...listening, id: 'text.fixture.no-turns', body: '応答があります。', turns: [] },
          reading,
        ],
      }],
      mediaResources: [{ id: 'planned.turn', kind: 'audio', status: 'planned', plannedReason: 'Voz pendiente.' }],
    });

    expect(inventory.slots.find(slot => slot.id === 'example:ex.grammar.no-ref').status).toBe('missing-reference');
    expect(inventory.slots.find(slot => slot.sourceId === `${listening.id}.turn.01`)).toMatchObject({
      category: 'texts', status: 'missing-reference', expected: true,
    });
    expect(inventory.slots.find(slot => slot.sourceId === 'stable.turn').status).toBe('planned');
    expect(inventory.slots.find(slot => slot.sourceId === 'text.fixture.no-turns')).toMatchObject({
      id: 'text:text.fixture.no-turns.body', status: 'missing-reference', expected: true,
    });
    expect(inventory.slots.find(slot => slot.sourceId === reading.id)).toMatchObject({
      status: 'exempt', expected: false, reason: expect.stringContaining('scripts/generate-text-runtime.mjs'),
    });
    expect(inventory.references.some(reference => reference.sourceId === grammar.patterns[0].id)).toBe(true);
    expect(inventory.slots.some(slot => slot.model?.patternId === grammar.patterns[0].id)).toBe(false);
  });
});

it('includes explicitly taught legacy models and resolves an external canonical alias without duplicate models', () => {
  const result=buildAudioModelInventory({
    lexiconTables:[{level:'N4',domainId:'later',entries:[{id:'alias',reusesCanonicalItemId:'word.legacy',examples:[]}]}],
    teachingModels:[{id:'word.legacy',category:'lemmas',level:'F',source:'legacy-payload.json',form:'いえ',reading:'ie',audioRef:'voice.word'}, {id:'kana.a',category:'foundations',level:'F',source:'legacy-payload.json',form:'あ',reading:'a',audioRef:'voice.a'}],
    mediaResources:[{id:'voice.word',kind:'audio',status:'available',file:'word.ogg'},{id:'voice.a',kind:'audio',status:'planned',plannedReason:'pendiente'}],existingFiles:new Set(['word.ogg']),
  });
  expect(result.summary.lemmas.F).toMatchObject({expected:1,available:1});
  expect(result.summary.lemmas.N4.expected).toBe(0);
  expect(result.summary.foundations.F).toMatchObject({expected:1,available:0,planned:1});
  expect(result.slots).toHaveLength(2);
});
