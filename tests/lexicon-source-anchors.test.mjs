import { expect, it } from 'vitest';
import { anchorLexiconSources } from '../scripts/anchor-lexicon-sources.mjs';

it('anchors exact dictionary pairs and canonical aliases without modifying existing editorial decisions', () => {
  const decision = { decisionId: 'human-sense', jmdictId: 1, senseIds: ['2'] };
  const tables = [{ file: 'n4.json', data: { level: 'N4', entries: [
    { id: 'new', lemma: '家', reading: 'いえ', reusesCanonicalItemId: 'canonical' },
    { id: 'reviewed', lemma: '家', reading: 'いえ', lexicalResolution: decision },
  ] } }, { file: 'n5.json', data: { level: 'N5', entries: [{ id: 'canonical', lemma: '家', reading: 'いえ' }, { id: 'untouched', lemma: '家', reading: 'いえ' }] } }];
  const result = anchorLexiconSources(tables, [{ word: '家', reading: 'いえ', jmdictId: 1, senseIds: ['1', '2'] }]);
  expect(result.changes.map(change => change.id)).toEqual(['new', 'canonical']);
  expect(result.updated[0].data.entries[1].lexicalResolution).toEqual(decision);
  expect(tables[0].data.entries[0].lexicalResolution).toBeUndefined();
  expect(result.updated[1].data.entries[1].lexicalResolution).toBeUndefined();
});

it('leaves unknown, ambiguous and contradicting source IDs unresolved', () => {
  const entries = [
    { id: 'unknown', lemma: '龘龘', reading: 'いえ' },
    { id: 'ambiguous', lemma: '家', reading: 'いえ' },
    { id: 'contradiction', lemma: '事', reading: 'こと', source: { lexicon: 'JMdict NG 1000001' } },
  ];
  const result = anchorLexiconSources([{ file: 'n3.json', data: { level: 'N3', entries } }], [
    { word: '家', reading: 'いえ', jmdictId: 1, senseIds: ['1'] }, { word: '家', reading: 'いえ', jmdictId: 2, senseIds: ['1'] },
    { word: '事', reading: 'こと', jmdictId: 1000002, senseIds: ['1'] },
  ]);
  expect(result.changes).toEqual([]);
  expect(result.unresolved.map(issue => issue.reason)).toEqual(['pair-not-unique-in-pool', 'pair-not-unique-in-pool', 'source-jmdict-id-mismatch']);
});
