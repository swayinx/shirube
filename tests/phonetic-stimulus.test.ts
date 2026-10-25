import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { validateContentBatchSet, type CatalogSnapshot } from '../src/content/schema';

it('phonetic samples do not introduce vocabulary dependencies into earlier examples', () => {
  const domain = 'd07-desplazamientos-estaciones';
  const lexicon = JSON.parse(readFileSync(`src/content/lexicon/${domain}.json`, 'utf8'));
  const grammar = JSON.parse(readFileSync(`src/content/grammar/${domain}.json`, 'utf8'));
  const item: CatalogSnapshot['items'][number] = { id: 'fixture.sound.kara', form: 'から', reading: 'から' };
  const validate = () => validateContentBatchSet(
    [{ file: 'lexicon.json', data: lexicon }], [{ file: 'grammar.json', data: grammar }],
    { items: [item], lessonIds: [], unitIds: [], taughtKanaSupportItemIds: [] },
  ).filter(issue => issue.message.includes('segmento de apoyo から'));
  expect(validate().length).toBeGreaterThan(0);
  item.contentRole = 'phonetic-stimulus';
  expect(validate()).toEqual([]);
  item.contentRole = 'instructional-stimulus';
  expect(validate()).toEqual([]);
});
