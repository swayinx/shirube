import { describe, expect, it } from 'vitest';
import { practiceRound } from '../src/course/practice-round';
describe('D14 practice windows', () => {
  it('keeps a 56-task historical bank in order across five bounded rounds', () => {
    expect(practiceRound(11, 56, 'N4.01.3')).toMatchObject({ number: 1, count: 5, position: 12, size: 12, endsRound: true, endsLesson: false });
    expect(practiceRound(12, 56, 'N4.01.3')).toMatchObject({ number: 2, position: 1, size: 12 });
    expect(practiceRound(55, 56, 'N4.01.3')).toMatchObject({ number: 5, position: 8, size: 8, endsRound: true, endsLesson: true });
  });
  it('uses upper-level limits and bounds mixed reviews without dropping tasks', () => {
    for (const reference of ['N3.01.1', 'N2.01.1', 'N1.01.1']) expect(practiceRound(15, 40, reference)).toMatchObject({ size: 16, endsRound: true, endsLesson: false });
    for (const reference of ['F.01.1', 'N5.01.1', 'T.01.1', 'repaso']) expect(practiceRound(11, 40, reference).size).toBe(12);
    expect(() => practiceRound(40, 40, 'N5.01.1')).toThrow(RangeError);
  });
});
