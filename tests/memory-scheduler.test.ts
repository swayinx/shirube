import { describe, expect, it } from 'vitest';
import { createEmptyCard, fsrs, Rating, type FSRSParameters } from 'ts-fsrs';
import policy from '../src/course/memory-policy.json';
import { projectMemory, type MemoryRatingEvent } from '../src/course/memory-scheduler';

const event = (id: string, at: string, outcome: MemoryRatingEvent['outcome'] = 'correct', objectiveId = 'kana.a'): MemoryRatingEvent => ({
  id, at, objectiveId, modality: 'keyboard', dimension: 'kana-decoding', outcome,
});

describe('projectMemory', () => {
  it('uses ts-fsrs scheduling for successful reviews and carries policy/model tags', () => {
    const events = [
      event('one', '2026-01-01T12:00:00.000Z'),
      event('two', '2026-01-20T12:00:00.000Z'),
    ];
    const projection = projectMemory(events);
    const scheduler = fsrs(policy.parameters as FSRSParameters);
    const first = scheduler.next(createEmptyCard(new Date(events[0].at)), new Date(events[0].at), Rating.Good);
    const second = scheduler.next(first.card, new Date(events[1].at), Rating.Good);
    const card = projection.cards['kana.a'];

    expect(card.card.state).toBe(second.card.state);
    expect(card.dueAt).toBe(second.card.due.toISOString());
    expect(Date.parse(card.dueAt)).toBeGreaterThan(Date.parse(events[1].at));
    expect(card.reviewCount).toBe(2);
    expect(card.lastReviewAt).toBe(events[1].at);
    expect(projection).toMatchObject({
      schema: 'shirube.memory-projection.v1',
      policyVersion: policy.policyVersion,
      packageVersion: '5.4.2',
      modelVersion: 'FSRS-6',
    });
  });

  it('maps later failures to Again and uses the library due date', () => {
    const events = [
      event('one', '2026-01-01T00:00:00.000Z'),
      event('two', '2026-02-01T00:00:00.000Z', 'wrong'),
    ];
    const scheduler = fsrs(policy.parameters as FSRSParameters);
    const first = scheduler.next(createEmptyCard(new Date(events[0].at)), new Date(events[0].at), Rating.Good);
    const expected = scheduler.next(first.card, new Date(events[1].at), Rating.Again);
    const card = projectMemory(events).cards['kana.a'];

    expect(card.card.state).toBe(expected.card.state);
    expect(card.card.lapses).toBe(expected.card.lapses);
    expect(card.dueAt).toBe(expected.card.due.toISOString());
  });

  it('maps omissions to the same FSRS result as Again', () => {
    const events = [
      event('one', '2026-01-01T00:00:00.000Z'),
      event('two', '2026-02-01T00:00:00.000Z', 'omitted'),
    ];
    const scheduler = fsrs(policy.parameters as FSRSParameters);
    const first = scheduler.next(createEmptyCard(new Date(events[0].at)), new Date(events[0].at), Rating.Good);
    const expected = scheduler.next(first.card, new Date(events[1].at), Rating.Again);
    const card = projectMemory(events).cards['kana.a'];
    expect(card.card.lapses).toBe(expected.card.lapses);
    expect(card.dueAt).toBe(expected.card.due.toISOString());
  });

  it('replays late arrivals in timestamp/id order, deduplicates exact IDs, and leaves inputs untouched', () => {
    const late = event('b', '2026-01-02T00:00:00.000Z', 'wrong');
    const early = event('a', '2026-01-01T00:00:00.000Z');
    const input = [late, early, { ...early }];
    const snapshot = structuredClone(input);
    const projected = projectMemory(input);

    expect(projected.cards).toEqual(projectMemory([early, late]).cards);
    expect(projected.duplicateEventCount).toBe(1);
    expect(projected.cards['kana.a'].lastEventId).toBe('b');
    expect(input).toEqual(snapshot);
    expect(input[0]).toBe(late);
  });

  it('rejects conflicting IDs and objective metadata instead of merging them', () => {
    expect(() => projectMemory([
      event('same', '2026-01-01T00:00:00.000Z'),
      event('same', '2026-01-02T00:00:00.000Z'),
    ])).toThrow(/Conflicting memory event ID/);
    expect(() => projectMemory([
      event('one', '2026-01-01T00:00:00.000Z'),
      { ...event('two', '2026-01-02T00:00:00.000Z'), dimension: 'lexical-meaning-retrieval' },
    ])).toThrow(/Conflicting memory metadata/);
  });

  it('keeps independent objectives and modalities as separate cards', () => {
    const projection = projectMemory([
      event('one', '2026-01-01T00:00:00.000Z', 'correct', 'kana.a'),
      { ...event('two', '2026-01-01T00:00:00.000Z', 'correct', 'kana.b'), modality: 'speech' },
    ]);
    expect(Object.keys(projection.cards).sort()).toEqual(['kana.a', 'kana.b']);
    expect(projection.cards['kana.a'].modality).toBe('keyboard');
    expect(projection.cards['kana.b'].modality).toBe('speech');
  });

  it('survives JSON round trips and preserves future event timestamps', () => {
    const future = '2099-05-06T07:08:09.000Z';
    const projection = projectMemory([event('future', future, 'omitted')]);
    const roundTrip = JSON.parse(JSON.stringify(projection)) as typeof projection;
    expect(roundTrip).toEqual(projection);
    expect(roundTrip.cards['kana.a'].lastReviewAt).toBe(future);
    expect(roundTrip.cards['kana.a'].card.last_review).toBe(future);
  });

  it('rejects invalid dates, IDs, and outcomes', () => {
    expect(() => projectMemory([event('bad-date', 'not a date')])).toThrow(/Invalid memory event date/);
    expect(() => projectMemory([event('bad-calendar-date', '2026-02-30T00:00:00.000Z')])).toThrow(/Invalid memory event date/);
    expect(() => projectMemory([event('', '2026-01-01T00:00:00.000Z')])).toThrow(/Invalid memory event id/);
    expect(() => projectMemory([{ ...event('bad-result', '2026-01-01T00:00:00.000Z'), outcome: 'redirected' } as never])).toThrow(/Invalid memory event outcome/);
  });
});
