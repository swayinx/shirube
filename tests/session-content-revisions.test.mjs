import { expect, it } from 'vitest';
import { assertHistoricalContent, contentDigest } from '../scripts/lib/session-content-revisions.mjs';
const before={id:'task',itemId:'item',kind:'short-answer',mode:'independent',objectiveId:'objective',responseSpec:{language:'ja'},acceptedAnswers:['old']};
const current={...before,acceptedAnswers:['corrected'],evidenceRevision:2};
const change={kind:'task',id:'task',lessonId:'lesson',before,afterSha256:contentDigest(current),reason:'Corrección del contenido fuente.',evidence:'source.json'};
const check=(record=current,changes=[change])=>assertHistoricalContent({kind:'task',id:'task',lessonId:'lesson',baselineHash:contentDigest(before),current:record,changes});
it('accepts only the exact documented transition and preserves the old baseline',()=>{
 expect(()=>check()).not.toThrow();
 expect(()=>check(current,[])).toThrow(/sin revisión/);
 expect(()=>check({...current,acceptedAnswers:['unreviewed']})).toThrow(/no revisado/);
 expect(()=>check(current,[{...change,before:{...before,acceptedAnswers:['changed baseline']}}])).toThrow(/baseline/);
});
it('rejects identity reassignment and a changed task without a new evidence revision',()=>{
 for(const record of [{...current,itemId:'different'},{...current,evidenceRevision:undefined}]) {
  expect(()=>check(record,[{...change,afterSha256:contentDigest(record)}])).toThrow();
 }
});
