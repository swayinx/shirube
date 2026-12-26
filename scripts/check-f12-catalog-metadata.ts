import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = JSON.parse(readFileSync(new URL('../src/course/f12-particles-batch.json', import.meta.url), 'utf8'));
const metadata = JSON.parse(readFileSync(new URL('../src/course/f12-catalog-metadata.json', import.meta.url), 'utf8'));
const taskContract = ({ prompt, stimulus, acceptedAnswers, rubricRef, payloadLoading, ...task }) => task;
assert.deepEqual(metadata.items.map(({ id }) => id), source.items.map(({ id }) => id), 'F12 item ID/order parity');
assert.deepEqual(metadata.objectives, source.objectives, 'F12 objective/prerequisite/gate parity');
assert.equal(metadata.lessons.length, source.lessons.length);
for (let i = 0; i < source.lessons.length; i++) {
  const expected = source.lessons[i], actual = metadata.lessons[i];
  assert.equal(Object.hasOwn(actual, 'intro'), false, `${expected.id}: teaching intro must stay in verified payload`);
  for (const key of ['id','payloadLoading','reference','unitId','title','description','note','coverTone','introducedObjectiveIds','status']) assert.deepEqual(actual[key], expected[key], `${expected.id}: ${key}`);
  assert.deepEqual(actual.itemIds, expected.items, `${expected.id}: item ID/order parity`);
  assert.deepEqual(actual.tasks.map(taskContract), expected.tasks.map(taskContract), `${expected.id}: task/modalities/gates parity`);
}
assert.deepEqual(metadata.units, source.units, 'F12 unit/order/modality gate parity');
assert.deepEqual(metadata.learningPathLessonIds, source.learningPathLessonIds, 'F12 learning order parity');
console.log(`F12 lightweight catalog parity: OK (${metadata.lessons.length} lessons, ${metadata.items.length} item IDs, ${metadata.objectives.length} objectives; task content omitted)`);
