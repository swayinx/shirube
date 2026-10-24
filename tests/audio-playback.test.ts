import { describe, expect, it } from 'vitest';
import { audioPlayedCompletely } from '../src/course/audio-playback';
const ranges = (...parts: [number, number][]) => ({ length: parts.length, start: (i: number) => parts[i][0], end: (i: number) => parts[i][1] });
describe('full audio playback evidence', () => {
  it('accepts complete playback and merged replay coverage with media-clock rounding', () => {
    expect(audioPlayedCompletely(2, ranges([0, 2]))).toBe(true);
    expect(audioPlayedCompletely(2, ranges([0, 0.8], [0.8001, 2]))).toBe(true);
  });
  it('rejects ended after seeking, gaps, partial playback and unknown duration', () => {
    for (const [duration, played] of [[2, ranges([1.97, 2])], [2, ranges([0, 0.2], [1.9, 2])],
      [2, ranges([0, 1])], [NaN, ranges([0, 2])], [Infinity, ranges([0, 2])], [0, ranges()], [2, ranges()]] as const)
      expect(audioPlayedCompletely(duration, played)).toBe(false);
  });
});
