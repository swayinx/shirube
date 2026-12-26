import assert from 'node:assert/strict';
import { createTemporarySsrServer } from './lib/teaching-source-server.ts';

const { server, close } = await createTemporarySsrServer(process.cwd(), 'mixed-review-payloads');
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const contract = await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const mixed = catalog.lessons.find(lesson => lesson.reviewBank);
  assert.ok(mixed?.tasks.length);
  await assert.rejects(contract.loadLessonPayload(mixed.id), /selected objective unit payload/);
  const unitBanks = new Map<string, Record<string, any>>(catalog.lessons.filter(lesson => lesson.reviewForUnitId)
    .map(lesson => [lesson.reviewForUnitId, lesson]));
  const payloads = new Map();
  for (const task of mixed.tasks) {
    const unitId = catalog.objectiveForTask(task).unitId;
    const bank = unitBanks.get(unitId);
    assert.ok(bank, `${task.id}: missing unit bank`);
    if (!payloads.has(bank.id)) payloads.set(bank.id, await contract.loadLessonPayload(bank.id));
    const payload = contract.requireLessonPayload(payloads.get(bank.id), bank.id);
    const hydrated = contract.taskFromLessonPayload(payload, task);
    assert.equal(hydrated.id, task.id);
    const source = payload.tasks.find(candidate => candidate.objectiveId === task.objectiveId
      && candidate.kind === task.kind && candidate.mode === 'review');
    assert.equal(hydrated.prompt, source.prompt);
    assert.equal(hydrated.stimulus, source.stimulus);
    assert.deepEqual(hydrated.acceptedAnswers, source.acceptedAnswers);
    assert.ok(payload.items.some(item => item.id === task.itemId && item.form?.trim()));
  }
  console.log(`OK: ${mixed.tasks.length} mixed tasks load verified content from ${payloads.size} unit payloads; full mixed payload rejected.`);
} finally { await close(); }
