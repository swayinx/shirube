import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
import {createServer} from './lib/check-server.mjs';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
 const catalog=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
 const engine=await server.ssrLoadModule('/src/course/session.ts');
 const route=await server.ssrLoadModule('/src/course/route.ts');
 const home=await server.ssrLoadModule('/src/course/overview.ts');
 const reviews=await server.ssrLoadModule('/src/course/reviews.ts');
 const lesson=catalog.lessons.find(lesson=>!lesson.review&&lesson.tasks.some(task=>task.mode==='independent'));
 const task=lesson.tasks.find(task=>task.mode==='independent');
 const attempts=Array.from({length:20_000},(_,index)=>({id:`real-catalog-perf-${index.toString().padStart(5,'0')}`,at:'2026-10-20T12:00:00.000Z',lessonId:lesson.id,taskId:task.id,itemId:task.itemId,objectiveId:task.objectiveId,kind:task.kind,mode:task.mode,answer:'fixture',outcome:'wrong',assisted:false,correction:false,round:0}));
 const session={...engine.freshSession(),completed:[...catalog.learningPathLessonIds],attempts};
 assert.equal(engine.decodeSession(session),session);
 const measure=fn=>{const begin=performance.now();const result=fn();return {result,ms:performance.now()-begin};};
 const sample=()=>{
  const current={...session,attempts:[...session.attempts]};
  const a=measure(()=>route.courseRoute(current,{access:'preview'}));
  const b=measure(()=>home.courseOverview(current,{access:'preview'}));
  const c=measure(()=>reviews.reviewOverview(current,{access:'preview',now:'2026-10-21T00:00:00.000Z'}));
  assert.equal(a.result.units.length,catalog.didacticUnits.length);
  assert.equal(b.result.counts.courseLessons,catalog.lessons.filter(lesson=>!lesson.review).length);
  assert.ok(c.result.dailyQueue.flatMap(group=>group.tasks).length<=25);
  return {route:a.ms,home:b.ms,reviews:c.ms,total:a.ms+b.ms+c.ms};
 };
 sample();const samples=Array.from({length:5},sample);const median=[...samples].sort((a,b)=>a.total-b.total)[2];
 console.log(JSON.stringify({scope:'complete-current-catalog-with-synthetic-history; no human-use claim',node:process.version,cpu:cpus()[0]?.model,counts:{items:catalog.items.length,objectives:catalog.objectives.length,lessons:catalog.lessons.length,units:catalog.didacticUnits.length,attempts:attempts.length},samples,median},null,2));
}finally{await server.close();}
