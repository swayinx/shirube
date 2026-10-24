import { test, expect } from 'vitest';
import { sameLexicalDecision, validateLexicalResolution } from '../src/content/lexical-resolution.ts';
import { contentEntryObjectiveIds, contentEntryTaskRevision } from '../scripts/lib/content-entry-objectives.mjs';

const candidates = [
  { word: '家', reading: 'いえ', jmdictId: 1, senseIds: ['1', '2'] },
  { word: '事', reading: 'こと', jmdictId: 2, senseIds: ['1'] },
];

test('revisar una entrada invalida evidencia anterior sin renumerar tareas ni bajar revisiones de plantilla', () => {
  expect(contentEntryTaskRevision()).toBe(1);
  expect(contentEntryTaskRevision(undefined, 3)).toBe(3);
  expect(contentEntryTaskRevision(2, 1)).toBe(2);
  expect(contentEntryTaskRevision(2, 2)).toBe(3);
});

test('resuelve forma, lectura, ID y sentidos contra el pool local', () => {
  expect(validateLexicalResolution({ decisionId: 'decision.fixture.house', jmdictId: 1, senseIds: ['2'] }, '家', 'いえ', candidates)).toBeUndefined();
  expect(validateLexicalResolution({ decisionId: 'decision.fixture.invalid', jmdictId: 99, senseIds: ['1'] }, '龘龘龘', 'いえ', candidates)).toMatch(/no resuelven contra el pool/u);
  expect(validateLexicalResolution({ decisionId: 'decision.fixture.sense', jmdictId: 1, senseIds: ['9'] }, '家', 'いえ', candidates)).toMatch(/senseIds/u);
});

test('permite solo compuesto transparente con justificación y componentes resueltos', () => {
  const resolution = {
    decisionId: 'decision.fixture.compound',
    exception: { kind: 'transparent-compound', justification: 'Composición transparente documentada para este uso.', components: [
      { form: '家', reading: 'いえ', jmdictId: 1, senseIds: ['1'] },
      { form: '事', reading: 'こと', jmdictId: 2, senseIds: ['1'] },
    ] },
  };
  expect(validateLexicalResolution(resolution, '家事', 'いえこと', candidates)).toBeUndefined();
  expect(validateLexicalResolution(resolution, '家事です', 'いえこと', candidates)).toMatch(/forma y lectura completas/u);
  expect(validateLexicalResolution(resolution, '事家', 'こといえ', candidates)).toMatch(/forma y lectura completas/u);
  expect(validateLexicalResolution({ ...resolution, exception: { ...resolution.exception, components: [...resolution.exception.components, resolution.exception.components[0]] } }, '家事', 'いえこと', candidates)).toMatch(/forma y lectura completas/u);
  expect(validateLexicalResolution({ ...resolution, exception: { ...resolution.exception, components: [resolution.exception.components[1], resolution.exception.components[0]] } }, '家事', 'いえこと', candidates)).toMatch(/forma y lectura completas/u);
  expect(validateLexicalResolution({ ...resolution, exception: { ...resolution.exception, justification: '' } }, '家事', 'いえこと', candidates)).toMatch(/justificación/u);
  expect(validateLexicalResolution({ ...resolution, exception: null }, '家事', 'いえこと', candidates)).toMatch(/excepción/u);
});

test('un alias solo comparte sentido si la decisión canónica coincide', () => {
  const canonical = { decisionId: 'decision.canonical', jmdictId: 1, senseIds: ['1', '2'] };
  const sameSense = { decisionId: 'decision.alias', jmdictId: 1, senseIds: ['2', '1'] };
  const newSense = { decisionId: 'decision.alias.new', jmdictId: 1, senseIds: ['2'] };
  expect(sameLexicalDecision(canonical, sameSense)).toBe(true);
  expect(sameLexicalDecision(canonical, newSense)).toBe(false);
  expect(sameLexicalDecision(canonical, undefined)).toBe(false);
  const alias = { id: 'word.n4.alias', lemma: '家', reading: 'いえ', kanji: [{ char: '家', role: 'recognition' }] };
  expect(contentEntryObjectiveIds(alias).kanji).toBe('obj.word.n4.alias.kana-structure-retrieval');
  const canonicalObjectives = [
    { id: 'obj.canonical.lexical-meaning-retrieval', dimension: 'lexical-meaning-retrieval', modality: 'reading' },
    { id: 'obj.canonical.written-form-production', dimension: 'written-form-production', modality: 'written-production' },
    { id: 'obj.canonical.kana-structure-retrieval', dimension: 'kana-structure-retrieval', modality: 'reading' },
  ];
  expect(contentEntryObjectiveIds(alias, false, canonicalObjectives)).toEqual({ meaning: canonicalObjectives[0].id, form: canonicalObjectives[1].id, kanji: canonicalObjectives[2].id });
  expect(contentEntryObjectiveIds({ ...alias, kanji: [] }, false, canonicalObjectives)).toEqual({meaning:canonicalObjectives[0].id,form:canonicalObjectives[1].id});
  expect(() => contentEntryObjectiveIds(alias, true, canonicalObjectives)).toThrow(/use una fila propia/u);
  expect(() => contentEntryObjectiveIds(alias, false, [...canonicalObjectives, {...canonicalObjectives[0],id:'obj.ambiguous'}])).toThrow(/unívocamente/u);
});
