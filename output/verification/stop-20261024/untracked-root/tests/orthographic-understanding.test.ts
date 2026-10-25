import { expect, it } from 'vitest';
import { validateTaskResponseContract } from '../src/course/response-contract';
import { buildUnitReviews } from '../src/course/review-catalog';
import type { Item, Lesson, Objective, Task } from '../src/course/catalog';

it('keeps writing-system knowledge distinct from reading, writing and listening skills', () => {
  const review = {status:'draft' as const,note:'Fixture de contrato.'};
  const item: Item = {id:'fixture.script',contentRole:'instructional-stimulus',form:'ひらがな',reading:'ひらがな',review};
  const objective: Objective = {id:'obj.fixture.script',itemId:item.id,unitId:'unit.fixture.script',modality:'reading',dimension:'orthographic-understanding',status:'draft',prerequisites:[],review};
  const task: Task = {id:'task.fixture.script',itemId:item.id,objectiveId:objective.id,kind:'short-answer',mode:'independent',prompt:'Identifica la escritura que cumple esta función.',stimulus:'Una terminación escrita con kana cursivos.',acceptedAnswers:['hiragana'],responseSpec:{language:'es',system:'free-text',input:'keyboard'}};
  expect(() => validateTaskResponseContract(task,()=>objective)).not.toThrow();
  expect(() => validateTaskResponseContract(task,()=>({...objective,modality:'speaking'}))).toThrow();
  expect(() => validateTaskResponseContract({...task,audioRef:'fixture.audio'},()=>objective)).toThrow();
  expect(() => validateTaskResponseContract({...task,responseSpec:{...task.responseSpec,input:'handwriting'}},()=>objective)).toThrow();
  const lesson: Lesson = {id:'lesson.fixture.script',reference:'Fixture',title:'Fixture',description:'Fixture',note:'Fixture',coverTone:'foundation',items:[item],introducedObjectiveIds:[objective.id],tasks:[task]};
  const banks=buildUnitReviews([{id:objective.unitId,title:'Fixture'}],[lesson],[objective],[item]);
  expect(banks).toHaveLength(2);
  expect(banks[0].tasks[0]).toMatchObject({kind:'short-answer',objectiveId:objective.id,acceptedAnswers:['hiragana'],responseSpec:task.responseSpec});
  expect(() => validateTaskResponseContract(banks[0].tasks[0],()=>objective)).not.toThrow();
});
