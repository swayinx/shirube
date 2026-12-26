import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const sourcePath = resolve('src/course/f12-particles-batch.json');
const outputPath = resolve('src/course/f12-catalog-metadata.json');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const lessons = source.lessons.map(({ items, tasks, intro: _teachingIntro, ...lesson }) => ({
  ...lesson,
  itemIds: items,
  tasks: tasks.map(({ prompt, stimulus, acceptedAnswers, rubricRef, ...task }) => task),
}));
const metadata = {
  schema: 1,
  items: source.items.map(({ id, review }) => ({ id, review })),
  objectives: source.objectives,
  lessons,
  units: source.units,
  learningPathLessonIds: source.learningPathLessonIds,
};
const expected = `${JSON.stringify(metadata, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const current = await readFile(outputPath, 'utf8').catch(() => '');
  if (current !== expected) throw new Error('F12 catalog metadata is stale; run npm run generate:f12-catalog-metadata.');
  console.log(`F12 metadata current: ${source.lessons.length} lessons; task content omitted.`);
} else {
  await writeFile(outputPath, expected);
  console.log(`F12 metadata generated: ${source.lessons.length} lessons; task content omitted.`);
}
