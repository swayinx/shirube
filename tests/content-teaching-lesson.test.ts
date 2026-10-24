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
