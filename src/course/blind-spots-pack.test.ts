import assert from 'node:assert/strict';
import test from 'node:test';
import {
  IME_HOMOPHONE_DRILLS,
  IMMERSION_BRIDGES,
  KEIGO_SCENARIOS,
  ONOMATOPOEIA_CHUNKS,
  SPOKEN_CONTRACTIONS,
  type BunkachoKeigoType
} from './blind-spots-pack';

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

function collectStrings(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(collectStrings);
  }
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(collectStrings);
  }
  return [];
}

test('SPOKEN_CONTRACTIONS tiene al menos 8 pares únicos con registro y ejemplo', () => {
  assert.ok(SPOKEN_CONTRACTIONS.length >= 8);

  const ids = new Set<string>();
  const contractedForms = new Set<string>();

  for (const item of SPOKEN_CONTRACTIONS) {
    assert.ok(!ids.has(item.id), `ID duplicado: ${item.id}`);
    assert.ok(!contractedForms.has(item.contractedForm), `Forma contraída duplicada: ${item.contractedForm}`);
    ids.add(item.id);
    contractedForms.add(item.contractedForm);

    assert.ok(item.allowedRegisters.length > 0);
    assert.ok(item.prohibitedRegisters.length > 0);
    assert.ok(item.example.full.length > 0);
    assert.ok(item.example.contracted.length > 0);
    assert.notEqual(item.example.full, item.example.contracted);
  }
});

test('ONOMATOPOEIA_CHUNKS tiene al menos 8 ítems únicos con chunk gramatical obligatorio', () => {
  assert.ok(ONOMATOPOEIA_CHUNKS.length >= 8);

  const ids = new Set<string>();
  const baseForms = new Set<string>();

  for (const item of ONOMATOPOEIA_CHUNKS) {
    assert.ok(!ids.has(item.id), `ID duplicado: ${item.id}`);
    assert.ok(!baseForms.has(item.baseForm), `Forma base duplicada: ${item.baseForm}`);
    ids.add(item.id);
    baseForms.add(item.baseForm);

    assert.ok(item.mandatoryChunk.includes(item.baseForm), `Chunk sin forma base: ${item.mandatoryChunk}`);
    assert.ok(item.grammaticalPattern.length > 0);
  }

  const voicedCount = ONOMATOPOEIA_CHUNKS.filter((item) => item.dakutenPair !== null).length;
  assert.ok(voicedCount >= 5, 'Debe incluir pares sonoros/dakuten');
});

test('KEIGO_SCENARIOS cubre exactamente las 5 categorías oficiales de Bunkacho', () => {
  const expectedTypes: BunkachoKeigoType[] = [
    '尊敬語',
    '謙譲語Ⅰ',
    '謙譲語Ⅱ',
    '丁寧語',
    '美化語'
  ];

  const foundTypes = new Set(KEIGO_SCENARIOS.map((item) => item.bunkachoType));
  assert.equal(foundTypes.size, 5);

  for (const expected of expectedTypes) {
    assert.ok(foundTypes.has(expected), `Falta categoría Bunkacho: ${expected}`);
  }

  const ids = new Set(KEIGO_SCENARIOS.map((item) => item.id));
  assert.equal(ids.size, KEIGO_SCENARIOS.length);

  for (const scenario of KEIGO_SCENARIOS) {
    assert.ok(scenario.situation.length > 0);
    assert.ok(scenario.speakerRole.length > 0);
    assert.ok(scenario.listenerRole.length > 0);
    assert.ok(scenario.exampleSentence.length > 0);
  }
});

test('IME_HOMOPHONE_DRILLS tiene al menos 8 grupos reales sin duplicados y con cloze', () => {
  assert.ok(IME_HOMOPHONE_DRILLS.length >= 8);

  const ids = new Set<string>();
  const kanaInputs = new Set<string>();

  for (const drill of IME_HOMOPHONE_DRILLS) {
    assert.ok(!ids.has(drill.id), `ID duplicado: ${drill.id}`);
    assert.ok(!kanaInputs.has(drill.kanaInput), `Lectura IME duplicada: ${drill.kanaInput}`);
    ids.add(drill.id);
    kanaInputs.add(drill.kanaInput);

    assert.ok(drill.candidates.length >= 2, `Grupo IME con menos de 2 candidatos: ${drill.id}`);
    const kanjis = new Set<string>();
    for (const candidate of drill.candidates) {
      assert.ok(!kanjis.has(candidate.kanji), `Kanji duplicado en ${drill.id}: ${candidate.kanji}`);
      kanjis.add(candidate.kanji);
      assert.ok(candidate.clozeSentence.includes('＿＿'), `Falta hueco cloze en ${candidate.kanji}`);
    }
  }
});

test('IMMERSION_BRIDGES incluye NPO Tadoku, NHK News Web Easy, OJAD y Yomitan con URL válida', () => {
  const requiredNames = ['NPO Tadoku', 'NHK News Web Easy', 'OJAD', 'Yomitan'];
  const names = IMMERSION_BRIDGES.map((item) => item.name);

  for (const required of requiredNames) {
    assert.ok(
      names.some((name) => name.includes(required)),
      `Falta puente de inmersión: ${required}`
    );
  }

  const ids = new Set(IMMERSION_BRIDGES.map((item) => item.id));
  assert.equal(ids.size, IMMERSION_BRIDGES.length);

  for (const bridge of IMMERSION_BRIDGES) {
    assert.ok(bridge.url.startsWith('https://'), `URL inválida: ${bridge.url}`);
    assert.ok(bridge.suggestedLevel.length > 0);
  }
});

test('Todo el catálogo tiene 0 emojis y lecturas limpias sin barras /.../', () => {
  const allStrings = collectStrings([
    SPOKEN_CONTRACTIONS,
    ONOMATOPOEIA_CHUNKS,
    KEIGO_SCENARIOS,
    IME_HOMOPHONE_DRILLS,
    IMMERSION_BRIDGES
  ]);

  for (const text of allStrings) {
    assert.equal(EMOJI_PATTERN.test(text), false, `Emoji detectado en: ${text}`);
  }

  for (const item of SPOKEN_CONTRACTIONS) {
    assert.equal(item.readingFull.includes('/'), false);
    assert.equal(item.readingContracted.includes('/'), false);
    assert.equal(item.example.readingContracted.includes('/'), false);
  }
});
