import { expect, it } from 'vitest';
import { dispositionLinkIssues, reconcileDispositionLinks } from '../scripts/lib/curriculum-disposition-links.mjs';
const lesson={id:'lesson',tasks:[{mode:'independent'},{mode:'independent'}]};
const unit=(editorialId,id='unit')=>({id,lessons:['lesson'],parts:[{editorialId,status:'implemented',lessonIds:['lesson']}]});
const row=(id,disposition='partial-in-demo',unitIds=['unit'])=>({id,disposition,unitIds});

it('checks reciprocal links equally in F, upper levels and transversal T',()=>{
  for(const id of ['F.01.1','N3.01.2','T.01.5']){
    expect(dispositionLinkIssues([row(id)],[unit(id)],[lesson])).toEqual([]);
    expect(dispositionLinkIssues([row(id,'planned',[])],[unit(id)],[lesson]).join('\n')).toMatch(/recíproco/u);
    expect(dispositionLinkIssues([row(id,'partial-in-demo',['wrong-unit'])],[unit(id)],[lesson]).join('\n')).toMatch(/no contiene/u);
  }
});
it('rejects unrelated editorial parts, missing lessons and a fake implemented part',()=>{
  expect(dispositionLinkIssues([row('N3.01.2')],[unit('F.01.1')],[lesson]).join('\n')).toMatch(/no contiene/u);
  expect(dispositionLinkIssues([row('N3.01.2')],[unit('N3.01.2')],[]).join('\n')).toMatch(/inexistente/u);
  expect(dispositionLinkIssues([row('N3.01.2')],[unit('N3.01.2')],[{...lesson,tasks:[]}]).join('\n')).toMatch(/dos oportunidades/u);
});
it('reconciles a demonstrated selection as partial, preserving prior states and refusing explicit deferrals',()=>{
  const input={rows:[row('N3.01.2','planned',[])]};
  const result=reconcileDispositionLinks(input,{units:[unit('N3.01.2')],lessons:[lesson]});
  expect(result.disposition.rows[0]).toMatchObject({disposition:'partial-in-demo',unitIds:['unit']});
  expect(input.rows[0].disposition).toBe('planned');
  expect(reconcileDispositionLinks(result.disposition,{units:[unit('N3.01.2')],lessons:[lesson]}).changes).toEqual([]);
  expect(()=>reconcileDispositionLinks({rows:[row('N3.01.2','deferred',[])]},{units:[unit('N3.01.2')],lessons:[lesson]})).toThrow(/aplazamiento/u);
});
