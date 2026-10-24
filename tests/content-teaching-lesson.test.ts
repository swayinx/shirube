import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validateContentBatchSet } from '../src/content/schema';

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, any>;

describe('grammar teaching lesson location', () => {
  it('requires an existing lesson no later than the practice bank lesson', () => {
    const lexicon = readJson('src/content/lexicon/d12-comparacion-lectura-integrada.json');
    const grammar = readJson('src/content/grammar/d12-comparacion-lectura-integrada.json');
    const file = 'src/content/grammar/d12-comparacion-lectura-integrada.json';
    const catalog = { items: [], lessonIds: [], unitIds: [], taughtKanaSupportItemIds: [] };
    const validate = () => validateContentBatchSet(
      [{ file: 'src/content/lexicon/d12-comparacion-lectura-integrada.json', data: lexicon }],
      [{ file, data: grammar }], catalog, [], new Set([file]),
    );
    const pattern = grammar.patterns.find((item: any) => item.id === 'pat.n5.d12.dochira');

    pattern.teachingLessonId = 'missing.lesson';
    expect(validate().some(issue => issue.path.endsWith('.teachingLessonId') && issue.message.includes('no existe'))).toBe(true);
    pattern.teachingLessonId = 'batch.n5.d12.l06';
    expect(validate().some(issue => issue.path.endsWith('.teachingLessonId') && issue.message.includes('después'))).toBe(true);
    pattern.teachingLessonId = 'batch.n5.d12.l03';
    expect(validate().some(issue => issue.path.endsWith('.teachingLessonId'))).toBe(false);
  });
});


it('requires a reusable construction to exist and be declared as a prerequisite', () => {
  const lexicon = readJson('src/content/lexicon/d12-comparacion-lectura-integrada.json');
  const grammar = readJson('src/content/grammar/d12-comparacion-lectura-integrada.json');
  const file = 'grammar.json';
  const pattern = grammar.patterns[0];
  pattern.reusesPatternId = 'fixture.prior.pattern';
  const catalog = { items: [{ id: 'fixture.prior.pattern', form: '既習', reading: 'きしゅう' }],
    lessonIds: [], unitIds: [], taughtKanaSupportItemIds: [], canonicalObjectives: [] as Array<{id:string;itemId:string;modality:string;dimension:string}> };
  const validate = () => validateContentBatchSet([{file:'lexicon.json',data:lexicon}], [{file,data:grammar}], catalog, [], new Set([file]))
    .filter(issue => issue.path.includes('reusesPatternId'));
  expect(validate().length).toBeGreaterThan(0);
  pattern.prerequisiteIds.push(pattern.reusesPatternId);
  expect(validate().some(issue => issue.message.includes('existente'))).toBe(true);
  catalog.canonicalObjectives.push({id:'fixture.prior.objective',itemId:pattern.reusesPatternId,modality:'written-production',dimension:'written-structure-retrieval'});
  expect(validate()).toEqual([]);
});

it('rejects a retrieval target absent from its example', () => {
  const lexicon = readJson('src/content/lexicon/d13-vida-cotidiana-complementaria.json');
  const entry = lexicon.entries.find((entry: any) => entry.lemma === '忘れる');
  const catalog = { items: [], lessonIds: [], unitIds: [], taughtKanaSupportItemIds: [] };
  const validate = () => validateContentBatchSet([{file:'lexicon.json',data:lexicon}], [], catalog, [], new Set(['lexicon.json']))
    .filter(issue => issue.path.endsWith('.retrievalTarget'));
  expect(validate()).toEqual([]);
  entry.examples[0].retrievalTarget = '忘れる';
  expect(validate()).toHaveLength(1);
});
