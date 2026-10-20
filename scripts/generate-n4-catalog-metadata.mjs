import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const sourcePath = resolve('src/course/n4-short-forms-batch.json');
const outputPath = resolve('src/course/n4-catalog-metadata.json');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const lessons = source.lessons.map(({ itemIds, tasks, intro: _teachingIntro, ...lesson }) => ({
  ...lesson,
  itemIds,
  tasks: tasks.map(({ prompt: _prompt, stimulus: _stimulus, acceptedAnswers: _acceptedAnswers, acceptedVariants: _acceptedVariants, kanaRequirement: _kanaRequirement, lexemeId: _lexemeId, sourceRef: _sourceRef, ...task }) => task),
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
  if (current !== expected) throw new Error('N4 catalog metadata is stale; run npm run generate:n4-catalog-metadata.');
  console.log(`N4 metadata current: ${source.lessons.length} lessons; task content omitted.`);
} else {
  await writeFile(outputPath, expected);
  console.log(`N4 metadata generated: ${source.lessons.length} lessons; task content omitted.`);
}
