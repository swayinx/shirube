import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applySiblingBurying,
  computeFireImplicitCredits,
  orderBacklogByDescendingRetrievability,
  type FireEdge
} from './fire-propagation';

test('FIRe aísla modalidades y filtra ateji, irregulares y lecturas distintas', () => {
  const edges: FireEdge[] = [
    { fromId: 'word.sensei', toId: 'kanji.sei', readingKey: 'せい', modality: 'reading', weight: 1 },
    { fromId: 'word.sensei', toId: 'kanji.sei', readingKey: 'せい', modality: 'writing', weight: 1 },
    { fromId: 'word.sensei', toId: 'kanji.sei.ikiru', readingKey: 'い', modality: 'reading', weight: 1 },
    { fromId: 'word.baka', toId: 'kanji.uma', modality: 'reading', weight: 1, opaqueCompound: true },
    { fromId: 'word.itte', toId: 'pat.te-form', modality: 'reading', weight: 1, irregular: true },
    { fromId: 'kanji.sei', toId: 'rad.sei-base', modality: 'reading', weight: 0.5 }
  ];

  const states = {
    'kanji.sei': { directIndependentReps: 3, retrievability: 0.72 },
    'kanji.sei.ikiru': { directIndependentReps: 3, retrievability: 0.72 },
    'kanji.uma': { directIndependentReps: 3, retrievability: 0.72 },
    'pat.te-form': { directIndependentReps: 3, retrievability: 0.72 },
    'rad.sei-base': { directIndependentReps: 2, retrievability: 0.65 }
  };

  const credits = computeFireImplicitCredits(
    {
      itemId: 'word.sensei',
      modality: 'reading',
      readingKey: 'せい',
      correct: true,
      assisted: false,
      correction: false
    },
    edges,
    states
  );

  assert.equal(credits['kanji.sei'], 0.4);
  assert.equal(credits['rad.sei-base'], 0.08);
  assert.equal(credits['kanji.sei.ikiru'], undefined);
  assert.equal(credits['kanji.uma'], undefined);
  assert.equal(credits['pat.te-form'], undefined);
});

test('FIRe no otorga crédito si hay ayuda, fallo o menos de 2 recuperaciones directas', () => {
  const edges: FireEdge[] = [
    { fromId: 'word.a', toId: 'kanji.a', modality: 'reading', weight: 1 }
  ];

  const assisted = computeFireImplicitCredits(
    { itemId: 'word.a', modality: 'reading', correct: true, assisted: true, correction: false },
    edges,
    { 'kanji.a': { directIndependentReps: 3, retrievability: 0.8 } }
  );
  assert.deepEqual(assisted, {});

  const unlearned = computeFireImplicitCredits(
    { itemId: 'word.a', modality: 'reading', correct: true, assisted: false, correction: false },
    edges,
    { 'kanji.a': { directIndependentReps: 1, retrievability: 0.8 } }
  );
  assert.deepEqual(unlearned, {});
});

test('Backlog ordenado por Descending Retrievability y sibling burying diario', () => {
  const ordered = orderBacklogByDescendingRetrievability([
    { itemId: 'a', retrievability: 0.42, dueAtMs: 100 },
    { itemId: 'b', retrievability: 0.85, dueAtMs: 200 },
    { itemId: 'c', retrievability: 0.63, dueAtMs: 150 }
  ]);
  assert.deepEqual(
    ordered.map((x) => x.itemId),
    ['b', 'c', 'a']
  );

  const now = 1_700_000_000_000;
  const { active, buried } = applySiblingBurying(
    [
      { itemId: 'word.1', lemmaKey: '生' },
      { itemId: 'word.2', lemmaKey: '水' }
    ],
    { 生: now - 2 * 3600_000 },
    now,
    20
  );
  assert.deepEqual(active.map((x) => x.itemId), ['word.2']);
  assert.deepEqual(buried.map((x) => x.itemId), ['word.1']);
});
