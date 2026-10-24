import { expect, test } from 'vitest';
import { indexFrequencyCandidates, lessonSelectionFrequency } from '../scripts/lib/lesson-frequency.mjs';

const pool = indexFrequencyCandidates({
  N5: [
    { word: '家', reading: 'いえ', jmdictId: 100, priority: true, priorityTags: ['ichi1', 'news1', 'nf12'] },
    { word: '橋', reading: 'はし', jmdictId: 200, priority: false, priorityTags: ['nf20'] },
    { word: '箸', reading: 'はし', jmdictId: 201, priority: true, priorityTags: ['news1', 'nf08'] },
    { word: '駅', reading: 'えき', jmdictId: 300, priority: true, priorityTags: ['ichi1', 'news1'] },
  ],
});

test('cuenta pares léxicos únicos y obtiene prioridad y mediana solo de NF disponibles', () => {
  const frequency = lessonSelectionFrequency([
    { lemma: ' 家 ', reading: 'いえ', lexicalResolution: { jmdictId: 100 } },
    { lemma: '家', reading: 'いえ', lexicalResolution: { jmdictId: 100 } },
    { lemma: '橋', reading: 'はし', lexicalResolution: { jmdictId: 200 } },
    { lemma: '駅', reading: 'えき', lexicalResolution: { jmdictId: 300 } },
    { lemma: '未掲載', reading: 'みけいさい' },
  ], pool);
  expect(frequency).toEqual({ source: 'JMdict priority tags', lemmaCount: 4, sampleSize: 3, commonCount: 2, newsRankMedian: 16 });
});

test('no inventa una resolución para homógrafos ambiguos ni acepta un ID incompatible', () => {
  expect(lessonSelectionFrequency([{ lemma: '橋', reading: 'はし' }], pool)).toMatchObject({sampleSize:1,commonCount:0,newsRankMedian:20});
  const ambiguous=indexFrequencyCandidates({N4:[{word:'橋',reading:'はし',jmdictId:200,priority:false,priorityTags:['nf20']},{word:'橋',reading:'はし',jmdictId:202,priority:true,priorityTags:['ichi1']}]});
  expect(lessonSelectionFrequency([{lemma:'橋',reading:'はし'}],ambiguous)).toBeUndefined();
  expect(lessonSelectionFrequency([{lemma:'橋',reading:'はし',lexicalResolution:{jmdictId:202}}],ambiguous)).toMatchObject({commonCount:1});
  expect(lessonSelectionFrequency([{ lemma: '橋', reading: 'はし', lexicalResolution: { jmdictId: 999 } }], pool)).toBeUndefined();
  expect(lessonSelectionFrequency([{ lemma: '橋', reading: 'はし', source: { jmdictId: 201 } }], pool)).toBeUndefined();
  expect(lessonSelectionFrequency([{lemma:'箸',reading:'はし',source:{jmdictId:201}}],pool)).toMatchObject({sampleSize:1,commonCount:1});
});

test('deduplica alias por forma y lectura, excluye support y no asigna NF desde ichi1/news1', () => {
  const frequency = lessonSelectionFrequency([
    { lemma: '家', reading: 'いえ', lexicalResolution: { jmdictId: 100 } },
    { lemma: '家', reading: 'いえ', reusesCanonicalItemId: 'word.canonical', lexicalResolution: { jmdictId: 100 } },
    { lemma: '駅', reading: 'えき', densityRole: 'support', lexicalResolution: { jmdictId: 300 } },
  ], pool);
  expect(frequency).toEqual({ source: 'JMdict priority tags', lemmaCount: 1, sampleSize: 1, commonCount: 1, newsRankMedian: 12 });
  expect(lessonSelectionFrequency([{ lemma: '駅', reading: 'えき', lexicalResolution: { jmdictId: 300 } }], pool)).toEqual({
    source: 'JMdict priority tags', lemmaCount: 1, sampleSize: 1, commonCount: 1,
  });
});

test('la lectura forma parte de la clave y la falta de fuente documentada deja el metadato ausente', () => {
  expect(lessonSelectionFrequency([{ lemma: '家', reading: 'うち' }], pool)).toBeUndefined();
  expect(lessonSelectionFrequency([{ lemma: '未掲載', reading: 'みけいさい', source: { lexicon: 'sin ID estructurado' } }], pool)).toBeUndefined();
});
