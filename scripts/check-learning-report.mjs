import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try{
 const c=await server.ssrLoadModule('/src/course/catalog.ts');
 const e=await server.ssrLoadModule('/src/course/session.ts');
 const {learningReport,learningScope}=await server.ssrLoadModule('/src/course/learning-report.ts');
 const {evidenceForUnit:projectUnitEvidence}=await server.ssrLoadModule('/src/course/evidence.ts');
 const runtime=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
 const requirements=new Map(await Promise.all(runtime.didacticUnits.map(async unit=>[unit.id,await runtime.loadUnitRequirements(unit.id)])));
 const evidenceForUnit=(unitId,session)=>projectUnitEvidence(unitId,session,requirements.get(unitId)??[]);
 const empty=e.freshSession();const zero=learningReport(empty);
 assert.equal(zero.coverage.totalObjectives,c.objectives.length);assert.equal(zero.records.length,0);
 assert.ok(zero.rows.every(row=>row.percent===null&&row.coveredObjectives===0));
 const task=(lessonId,itemId,kind,mode)=>{const lesson=c.lessons.find(l=>l.id===lessonId);return{lesson,task:lesson.tasks.find(t=>t.itemId===itemId&&t.kind===kind&&(!mode||t.mode===mode))};};
 let id=0;const event=({lesson,task},extra={})=>({id:`learning-report-${++id}`,at:'2026-10-15T12:00:00.000Z',lessonId:lesson.id,taskId:task.id,itemId:task.itemId,kind:task.kind,mode:task.mode,answer:e.expectedAnswer(c.itemFor(task.itemId),task.kind),outcome:'correct',assisted:task.mode==='guided',correction:false,round:1,...extra});
 const readA=task('demo.vowels','kana.a','reading','independent');
 const attempts=[event(task('demo.vowels','kana.a','reading','guided')),event(readA,{outcome:'wrong',answer:'zz'}),event(readA,{at:'2026-10-14T12:00:00.000Z',correction:true,assisted:true}),event(task('demo.review-vowels','kana.a','reading')),
 event(task('demo.vowels','kana.i','reading','independent'),{outcome:'omitted',answer:''}),event(task('demo.vowel-words','word.ai','meaning')),event(task('demo.review-mixed','word.ai','reading'),{outcome:'wrong',answer:'amor'}),event(task('demo.vowel-words','word.ai','writing'),{assisted:true})];
 const session={...empty,attempts,presentations:[...e.beginLessonPractice(empty).presentations,...e.beginLessonPractice({...empty,lessonIndex:1}).presentations]};
 e.decodeSession(session);const original=JSON.stringify(session);const report=learningReport(session);
 assert.deepEqual(report.records.map(r=>r.attempt.id),attempts.map(a=>a.id));assert.deepEqual(report.records.map(r=>r.index),[0,1,2,3,4,5,6,7]);
 assert.deepEqual(report.counts.outcomes,{correct:5,wrong:1,omitted:1,redirected:1});
 assert.deepEqual(report.counts.support,{none:5,guided:1,helped:1,corrected:1});assert.equal(report.counts.retries,1);assert.equal(report.counts.reviewAttempts,2);
 assert.equal(report.records.filter(r=>r.includedInRate).length,4);assert.equal(report.records[2].firstForTaskRound,false);
 const row=report.rows.find(row=>row.modality==='reading'&&row.dimension==='kana-decoding');
 assert.equal(row.total,3);assert.equal(row.correct,1);assert.equal(row.wrong,1);assert.equal(row.omitted,1);assert.equal(row.redirected,1);
 assert.equal(report.rows.find(row=>row.dimension==='written-form-production').percent,null);
 assert.equal(report.records[6].evaluated.reclassified,true);assert.equal(session.attempts[6].outcome,'wrong');
 assert.equal(report.coverage.introducedObjectives,new Set(session.presentations.flatMap(p=>p.objectiveIds)).size);
 assert.equal(report.coverage.coveredObjectives,3);assert.equal(report.coverage.correctObjectives,2);
 for(const unit of c.didacticUnits){const filtered=learningReport(session,{unitId:unit.id});assert.deepEqual(filtered.rows,evidenceForUnit(unit.id,session).rows);for(const record of filtered.records)assert.ok(unit.objectiveIds.includes(record.objective.id)||unit.supportObjectiveIds?.includes(record.objective.id));for(const part of unit.parts){const selected=learningReport(session,{unitId:unit.id,partId:part.id});assert.ok(selected.objectives.every(o=>unit.objectiveIds.includes(o.id)||unit.supportObjectiveIds?.includes(o.id)));if(!part.lessonIds.length)assert.equal(selected.coverage.totalObjectives,0);}}
 const selected=learningReport(session,{objectiveId:readA.task.objectiveId});assert.equal(selected.coverage.totalObjectives,1);assert.equal(selected.records.length,4);assert.equal(selected.rows[0].percent,50);
 const listeningReport=learningReport(session,{modality:'listening'});assert.equal(listeningReport.records.length,0);assert.ok(listeningReport.coverage.totalObjectives>0);assert.deepEqual(listeningReport.notEvaluated,[]);assert.ok(listeningReport.rows.every(row=>row.percent===null&&row.coveredObjectives===0));
 assert.equal(learningScope({unitId:c.didacticUnits[0].id}).scopeObjectives.length,c.didacticUnits[0].objectiveIds.length);
 for(const filter of [{unitId:'unknown'},{partId:'unknown'},{modality:'unknown'},{objectiveId:'unknown'},{unitId:c.didacticUnits[0].id,objectiveId:'obj.word.ai.kana-decoding'}])assert.throws(()=>learningReport(session,filter),RangeError);
 const {courseLocation}=await server.ssrLoadModule('/src/course/location.ts');
 assert.equal(courseLocation(empty).unit.id,c.didacticUnits[0].id);assert.equal(courseLocation(empty).band,'F');
 const mixed=c.lessons.find(l=>l.reviewBank);const sTask=mixed.tasks.find(t=>c.objectives.find(o=>o.id===t.objectiveId).unitId==='ud.fund.hiragana.s');
 const mixedSession=e.openLesson(empty,mixed.id,{reviewTaskIds:[sTask.id]});
 assert.equal(courseLocation(mixedSession).unit.id,'ud.fund.hiragana.s');assert.equal(courseLocation(mixedSession).review,true);
 const legacy={...empty,started:true,completed:['demo.vowels']};delete legacy.presentations;const legacyReport=learningReport(legacy,{unitId:c.didacticUnits[0].id});assert.equal(legacyReport.presentations.length,0);assert.equal(legacyReport.coverage.introducedObjectives,5);assert.ok(legacyReport.rows.every(row=>row.percent===null));
 assert.equal(JSON.stringify(session),original,'El informe no cambia registros ni evaluación original.');
 console.log('OK: informe compartido, 8 estados/registros, reloj regresivo, filtros de unidades/subtemas/habilidades/objetivos, apoyos/corrección/redirección, exposición legacy sin fecha e inmutabilidad.');
}finally{await server.close();}
