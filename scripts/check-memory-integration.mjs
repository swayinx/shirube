import assert from 'node:assert/strict';
import {createServer} from './lib/check-server.mjs';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
 const c=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
 const s=await server.ssrLoadModule('/src/course/session.ts');
 const e=await server.ssrLoadModule('/src/course/eligibility.ts');
 const r=await server.ssrLoadModule('/src/course/reviews.ts');
 const m=await server.ssrLoadModule('/src/course/memory-scheduler.ts');
 const lesson=c.lessonById.get('demo.vowels');
 const task=lesson.tasks.find(t=>t.mode==='independent'&&t.itemId==='kana.a');
 const event=(id,outcome,at,extra={})=>({id,outcome,at,lessonId:lesson.id,taskId:task.id,itemId:task.itemId,objectiveId:task.objectiveId,kind:task.kind,mode:task.mode,answer:'fixture',assisted:false,correction:false,round:0,...extra});
 const base={...s.freshSession(),presentations:[{id:'presentation',at:'2026-10-20T09:00:00.000Z',lessonId:lesson.id,objectiveIds:lesson.introducedObjectiveIds,source:'lesson-introduction'}]};
 const flatten=b=>b.flatMap(g=>g.tasks),find=(o,b)=>flatten(o[b]).find(t=>t.objectiveId===task.objectiveId);
 const options={access:'preview',now:'2026-10-20T12:00:00.000Z'};
 const success=event('success','correct','2026-10-20T10:00:00.000Z');
 const session={...base,attempts:[success]};
 const events=e.createCourseEvaluationContext(session,'reviews').memoryEvents;
 const expected=m.projectMemory(events).cards[task.objectiveId];
 const beforeText=JSON.stringify(session);
 const before=r.reviewOverview(session,{...options,now:success.at});
 assert.equal(find(before,'available').memory.dueAt,expected.dueAt);
 assert.ok(!flatten(before.dailyQueue).some(t=>t.objectiveId===task.objectiveId),'Un repaso futuro solo está en práctica voluntaria, no se adelanta como vencido.');
 const after=r.reviewOverview(session,{...options,now:new Date(Date.parse(expected.dueAt)+1)});
 assert.equal(find(after,'due').dueAt,expected.dueAt);
 assert.equal(find(after,'due').dueSource,'scheduler');
 assert.equal(JSON.stringify(session),beforeText);
 const wrong=event('wrong','wrong','2026-10-20T09:30:00.000Z');
 const retry=event('retry','correct','2026-10-20T09:31:00.000Z');
 const first=e.createCourseEvaluationContext({...base,attempts:[wrong,retry]},'reviews').memoryEvents;
 assert.deepEqual(first.map(x=>x.id),['wrong'],'La misma tarea/revisión/ronda no crea otra recuperación tras feedback.');
 assert.deepEqual(e.createCourseEvaluationContext({...base,attempts:[retry,wrong]},'reviews').memoryEvents,first,'La llegada tardía de la primera oportunidad no cambia la proyección de memoria.');
 const nextRound={...retry,id:'new-round',round:1};
 assert.equal(e.createCourseEvaluationContext({...base,attempts:[wrong,nextRound]},'reviews').memoryEvents.length,2);
 for(const attempt of [{...success,assisted:true},{...success,correction:true},{...success,evidenceRevision:99},{...success,at:'2026-10-20'}]) {
  assert.equal(e.createCourseEvaluationContext({...base,attempts:[attempt]},'reviews').memoryEvents.length,0,'Ayuda, revisión obsoleta o fecha parcial no fabrican una tarjeta.');
 }
 const legacy={...base,presentations:undefined,completed:[lesson.id]};
 assert.equal(e.createCourseEvaluationContext(legacy,'reviews').memoryEvents.length,0,'Exposición legacy no tiene fecha de memoria inventada.');
 const future=r.reviewOverview(session,{...options,now:'2026-10-19T00:00:00.000Z'});
 assert.equal(find(future,'available').clockAnomaly,true);
 const restored=s.decodeSession(JSON.parse(JSON.stringify(session)));
 assert.deepEqual(r.reviewOverview(restored,options),r.reviewOverview(session,options),'JSON/Sessionv1 reconstruye la misma cola y versión.');
 console.log('OK: FSRS integrado por objetivo/modalidad, vencimiento de biblioteca, primera oportunidad por tarea/ronda, ayuda/revisión/fechas legacy, reloj y replay Session v1.');
}finally{await server.close();}
