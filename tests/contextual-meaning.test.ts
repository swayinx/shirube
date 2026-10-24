import { describe, expect, it } from 'vitest';
import { lessons, itemFor } from '../src/course/catalog-runtime';
import { expectedAnswer, freshSession, recordAnswer } from '../src/course/session';

describe('declared contextual meaning scope', () => {
  it('keeps isolated alternatives while grading a narrower context and its feedback', () => {
    const lessonIndex=lessons.findIndex(lesson=>lesson.tasks.some(task=>task.kind==='meaning'&&task.mode==='independent'));
    const task=lessons[lessonIndex].tasks.find(task=>task.kind==='meaning'&&task.mode==='independent')!;
    const item={...itemFor(task.itemId),meaning:'sentido general',meanings:['sentido general','sentido contextual']};
    const answer=(value:string,contextual=false)=>recordAnswer({...freshSession(),lessonIndex,phase:'practice',answer:value},false,item,
      {...task,...(contextual?{acceptedAnswers:['sentido contextual']}:{})});
    expect(answer('sentido general').attempts.at(-1)?.outcome).toBe('correct');
    expect(answer('sentido contextual').attempts.at(-1)?.outcome).toBe('correct');
    expect(answer('sentido general',true).attempts.at(-1)?.outcome).toBe('wrong');
    expect(answer(' SENTIDO CONTEXTUAL ',true).attempts.at(-1)?.outcome).toBe('correct');
    expect(expectedAnswer(item,'meaning',{...task,acceptedAnswers:['sentido contextual']})).toBe('sentido contextual');
    expect(answer('ajeno').attempts.at(-1)?.outcome).toBe('wrong');
  });
});
