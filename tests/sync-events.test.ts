import { describe, expect, it } from 'vitest';
import { lessons } from '../src/course/catalog-runtime';
import { createCourseEvaluationContext } from '../src/course/eligibility';
import { reviewOverview } from '../src/course/reviews';
import { activeAttempt, decodeSession, freshSession, type Attempt } from '../src/course/session';
import { CourseVersionError, mergeReceivedEvents, sessionEventDelta, type ReceivedEvent } from '../src/learning/sync-events';

const lesson = lessons.find(value => value.id === 'demo.vowels')!;
const task = lesson.tasks.find(value => value.mode === 'independent')!;
const at = '2026-10-24T06:00:00.000Z';
const attempt = (id: string, extra: Partial<Attempt> = {}): Attempt => ({ id, at,
  lessonId: lesson.id, taskId: task.id, itemId: task.itemId, objectiveId: task.objectiveId,
  kind: task.kind, mode: task.mode, answer: 'a', outcome: 'correct', assisted: false,
  correction: false, round: 0, ...extra });
async function receipts(attempts: Attempt[]): Promise<ReceivedEvent[]> {
  const events = await sessionEventDelta('profile', undefined, { ...freshSession(), attempts }, at);
  return events.map((event, index) => ({ ...event, cursor: index + 1, receivedAt: at }));
}

describe('immutable learning event projection', () => {
  it('keeps each raw prefix and converges its separate server order', async () => {
    const a = attempt('a', { outcome: 'wrong', opportunityId: 'device-a-episode' });
    const b = attempt('b', { opportunityId: 'device-b-episode' });
    const incoming = await receipts([a, b]);
    const first = await mergeReceivedEvents({ ...freshSession(), completed: [lesson.id], attempts: [b] }, incoming);
    const second = await mergeReceivedEvents({ ...freshSession(), completed: [lesson.id], attempts: [a] }, incoming);
    expect(first.attempts.map(value => value.id)).toEqual(['b', 'a']);
    expect(second.attempts.map(value => value.id)).toEqual(['a', 'b']);
    expect(first.syncAttemptOrder).toEqual(second.syncAttemptOrder);
    expect(createCourseEvaluationContext(first, 'reviews').memoryEvents)
      .toEqual(createCourseEvaluationContext(second, 'reviews').memoryEvents);
    expect(createCourseEvaluationContext(first, 'reviews').memoryEvents).toHaveLength(2);
    const overview = (session: typeof first) => reviewOverview(session, {access:'preview',now:at});
    expect(overview(first)).toEqual(overview(second));
    expect(overview(first).due.flatMap(group=>group.tasks).some(value=>value.objectiveId===task.objectiveId)).toBe(false);
    expect(await mergeReceivedEvents(first, incoming)).toEqual(first);
  });

  it('keeps an imprecise original date and does not use import time for memory', async () => {
    const original = attempt('legacy-date', { at: '2026-10-20' });
    const incoming = await receipts([original]);
    expect(incoming[0].occurredAt).toBe(original.at);
    expect(incoming[0].payload.timestampSource).toBe('legacy-record');
    expect(await sessionEventDelta('profile',undefined,{...freshSession(),attempts:[original]},'2026-10-25T12:00:00.000Z'))
      .toEqual(incoming.map(({cursor: _cursor,receivedAt: _receivedAt,...event})=>event));
    const session = await mergeReceivedEvents(freshSession(), incoming);
    expect(session.attempts).toEqual([original]);
    expect(createCourseEvaluationContext(session, 'reviews').memoryEvents).toEqual([]);
  });

  it('rejects conflicting IDs, envelopes and course versions', async () => {
    const original = attempt('same');
    const incoming = await receipts([attempt('same', { answer: 'other' })]);
    await expect(mergeReceivedEvents({ ...freshSession(), attempts: [original] }, incoming)).rejects.toThrow('Conflicto');
    await expect(mergeReceivedEvents(freshSession(), [{ ...incoming[0], id: 'attempt:wrong' }])).rejects.toThrow('identity');
    await expect(mergeReceivedEvents(freshSession(), [{ ...incoming[0], payload: { ...incoming[0].payload, catalogVersion: 'unknown' } }])).rejects.toBeInstanceOf(CourseVersionError);
    await expect(mergeReceivedEvents(freshSession(), [{ ...incoming[0], cursor: -1 }])).rejects.toThrow('receipt');
  });

  it('does not let a remote event replace local feedback or draft', async () => {
    const local = attempt('local');
    const state = { ...freshSession(), started: true, phase: 'practice' as const,
      taskIndex: lesson.tasks.findIndex(value => value.id === task.id),
      answer: 'draft', feedback: 'correct' as const, attempts: [local] };
    const merged = await mergeReceivedEvents(state, await receipts([attempt('remote', { outcome: 'wrong', opportunityId: 'another-device' })]));
    expect(merged.answer).toBe('draft');
    expect(merged.feedback).toBe('correct');
    expect(activeAttempt(merged)?.id).toBe('local');
    expect(decodeSession(JSON.parse(JSON.stringify(merged)))).toEqual(merged);
  });

  it('hashes oversized stable IDs and records completion observation without inventing its date', async () => {
    const events = await sessionEventDelta('profile', undefined,
      { ...freshSession(), attempts: [attempt('a'.repeat(300))], completed: [lesson.id] }, at);
    expect(events[0].id).toMatch(/^attempt:sha256:[a-f0-9]{64}$/);
    expect(events[1].payload.timestampSource).toBe('completion-observation');
    const merged = await mergeReceivedEvents(freshSession(), events.map((event, index) => ({ ...event, cursor: index + 1, receivedAt: at })));
    expect(merged.completed).toEqual([lesson.id]);
    expect(merged.attempts[0].id).toBe('a'.repeat(300));
  });
});
