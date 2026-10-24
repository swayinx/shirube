import assert from 'node:assert/strict';
import { assertHistoricalContent, contentRevisionKey } from './lib/session-content-revisions.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createTemporarySsrServer} from './lib/teaching-source-server.mjs';
const root=process.cwd();
const baseline=JSON.parse(readFileSync(new URL('./fixtures/session-v1-order-baseline.json',import.meta.url),'utf8'));
const revisions=JSON.parse(readFileSync(new URL('./fixtures/session-v1-content-revisions.json',import.meta.url),'utf8'));
assert.equal(revisions.schema,'shirube.session-content-revisions.v1');
assert.equal(revisions.baselineCommit,baseline.source.commit);
assert.equal(new Set(revisions.changes.map(change=>contentRevisionKey(change.kind,change.id,change.lessonId))).size,revisions.changes.length);
const consumedRevisions=new Set();
const order=JSON.parse(readFileSync(new URL('../src/course/catalog-order.json',import.meta.url),'utf8'));
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(baseline.catalog.lessonIds.length,432);
assert.equal(baseline.catalog.reviewBankIds.length,81);
assert.equal(Object.values(baseline.hashes.tasksByLesson).reduce((n,rows)=>n+rows.length,0),20922);
assert.match(baseline.catalog.lessonIds[288],/^batch\.n4\./,'lessonIndex 288 debe seguir apuntando a N4.');
const ssr=await createTemporarySsrServer(root,'check-review-session');
const {server}=ssr;
try {
  const engine=await server.ssrLoadModule('/src/course/session.ts');
  const catalog=await server.ssrLoadModule('/src/course/catalog.ts');
  const runtime=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const {assertCatalogPrefix}=await server.ssrLoadModule('/src/course/catalog-order.ts');
  const {feedbackFor}=await server.ssrLoadModule('/prototipo-ui/beginner-input.ts');
  assert.equal(order.baselineCommit,baseline.source.commit);
  assert.deepEqual(catalog.items.map(value=>value.id).slice(0,baseline.catalog.itemIds.length),baseline.catalog.itemIds,'Los ítems de Session v1 conservan su prefijo completo.');
  assert.deepEqual(catalog.objectives.map(value=>value.id).slice(0,baseline.catalog.objectiveIds.length),baseline.catalog.objectiveIds,'Los objetivos anteriores conservan su prefijo completo.');
  assert.deepEqual(catalog.lessons.map(value=>value.id).slice(0,baseline.catalog.lessonIds.length),baseline.catalog.lessonIds,'Las 432 lecciones de Session v1 conservan posiciones y bytes de identidad.');
  assert.deepEqual(runtime.lessons.map(value=>value.id).slice(0,baseline.catalog.lessonIds.length),baseline.catalog.lessonIds,'El decoder consume el mismo prefijo serializado que el catálogo fuente.');
  assert.deepEqual(order.itemIds,catalog.items.map(value=>value.id),'El manifiesto versionado cubre el orden completo de ítems.');
  assert.deepEqual(order.objectiveIds,catalog.objectives.map(value=>value.id),'El manifiesto versionado cubre el orden completo de objetivos.');
  assert.deepEqual(order.lessonIds,catalog.lessons.map(value=>value.id),'El manifiesto versionado cubre el orden completo de lecciones y bancos.');
  const itemById=new Map(catalog.items.map(value=>[value.id,value]));
  const objectiveById=new Map(catalog.objectives.map(value=>[value.id,value]));
  const lessonById=new Map(catalog.lessons.map(value=>[value.id,value]));
  for(const [id,hash] of Object.entries(baseline.hashes.itemsById))assertHistoricalContent({kind:'item',id,baselineHash:hash,current:itemById.get(id),changes:revisions.changes,consumed:consumedRevisions});
  for(const [id,hash] of Object.entries(baseline.hashes.objectivesById))assertHistoricalContent({kind:'objective',id,baselineHash:hash,current:objectiveById.get(id),changes:revisions.changes,consumed:consumedRevisions});
  const currentTasks=new Map();
  for(const lesson of catalog.lessons)for(const task of lesson.tasks)currentTasks.set(`${lesson.id}\t${task.id}`,task);
  for(const [lessonId,records] of Object.entries(baseline.hashes.tasksByLesson)){
    const lesson=lessonById.get(lessonId);
    assert.ok(lesson,`lección histórica ausente: ${lessonId}`);
    assert.deepEqual(lesson.tasks.slice(0,records.length).map(task=>task.id),records.map(([id])=>id),`tareas Session v1 reordenadas: ${lessonId}`);
    for(const [id,hash] of records)assertHistoricalContent({kind:'task',id,lessonId,baselineHash:hash,current:currentTasks.get(`${lessonId}\t${id}`),changes:revisions.changes,consumed:consumedRevisions});
  }
  assert.equal(consumedRevisions.size,revisions.changes.length,'Todas las revisiones deben corresponder a cambios exactos del baseline, sin excepciones vacías.');
  const currentBanks=catalog.lessons.filter(lesson=>lesson.review).map(lesson=>lesson.id);
  assert.deepEqual(currentBanks.slice(0,baseline.catalog.reviewBankIds.length),baseline.catalog.reviewBankIds,'Los 81 bancos previos conservan su prefijo.');
  for(const bank of baseline.reviewBanks){
    const current=lessonById.get(bank.id);
    assert.deepEqual(current.items.slice(0,bank.itemIds.length).map(item=>item.id),bank.itemIds,`ítems del banco reordenados: ${bank.id}`);
    assert.deepEqual(current.tasks.slice(0,bank.objectiveIds.length).map(task=>task.objectiveId),bank.objectiveIds,`objetivos del banco reordenados: ${bank.id}`);
  }
  const baselineTaskIds=baseline.hashes.tasksByLesson['review.all-introduced'].map(([id])=>id);
  const currentGlobal=catalog.lessons.find(lesson=>lesson.id==='review.all-introduced');
  assert.equal(currentGlobal.tasks[1988]?.id,baselineTaskIds[1988],'El cursor legacy 1988 del banco global mantiene su tarea.');
  assert.equal(currentGlobal.tasks[1988]?.itemId,'word.n4.d01.anzen','La tarea legacy 1988 corresponde a 安全 y no a 親戚.');
  assert.equal(runtime.lessons[288]?.id,baseline.catalog.lessonIds[288]);
  for(const key of ['itemIds','objectiveIds','lessonIds']){
    const prefix=order[key];
    assert.throws(()=>assertCatalogPrefix(prefix,[...prefix.slice(0,100),'lesson.fixture.inserted',...prefix.slice(100)],key),RangeError,`${key}: insertar en medio debe fallar`);
    const reordered=[...prefix];[reordered[0],reordered[1]]=[reordered[1],reordered[0]];
    assert.throws(()=>assertCatalogPrefix(prefix,reordered,key),RangeError,`${key}: reordenar debe fallar`);
    assert.doesNotThrow(()=>assertCatalogPrefix(prefix,[...prefix,'lesson.fixture.appended'],key),`${key}: anexar debe pasar`);
  }
  const legacyResume=structuredClone(baseline.syntheticSessions.lessonResume);
  const resumeText=JSON.stringify(legacyResume);
  const resumed=engine.decodeSession(legacyResume);
  assert.equal(JSON.stringify(resumed),resumeText,'La sesión legacy no se normaliza ni se reescribe.');
  assert.equal(engine.activeLesson(resumed).id,baseline.catalog.lessonIds[288]);
  assert.equal(engine.activeLesson(resumed).tasks[0].id,baseline.hashes.tasksByLesson[baseline.catalog.lessonIds[288]][0][0]);
  assert.equal(resumed.answer,'borrador sintético');assert.equal(resumed.helpUsed,true);assert.equal(resumed.feedback,null);assert.equal(resumed.attempts.length,0);
  assert.equal(Object.hasOwn(resumed,'presentations'),false);assert.equal(Object.hasOwn(resumed,'reviewTaskIds'),false);
  const legacyGlobal=structuredClone(baseline.syntheticSessions.globalReview);
  const globalText=JSON.stringify(legacyGlobal);
  const decodedGlobal=engine.decodeSession(legacyGlobal);
  assert.equal(JSON.stringify(decodedGlobal),globalText,'El cursor global legacy tampoco se normaliza.');
  assert.equal(engine.activeLesson(decodedGlobal).id,'review.all-introduced');
  assert.equal(engine.activeLesson(decodedGlobal).tasks[1988].id,baselineTaskIds[1988]);
  const legacyTeaching=structuredClone(baseline.syntheticSessions.teachingCursor);
  assert.equal(JSON.stringify(engine.decodeSession(legacyTeaching)),JSON.stringify(legacyTeaching),'El cursor docente N4 sigue válido en su índice histórico.');
  assert.equal(engine.activeLesson(legacyTeaching).id,baseline.catalog.lessonIds[288]);
  const original=engine.freshSession();const originalText=JSON.stringify(original);
  const review=catalog.lessons.find(lesson=>lesson.id==='demo.review-vowels');
  const selected=[review.tasks[3].id,review.tasks[1].id];
  const direct=engine.beginLessonPractice(engine.openLesson(original,review.id,{reviewTaskIds:selected}));
  assert.equal(direct.phase,'practice','Entrar a un grupo abre directamente su primera pregunta.');
  assert.equal(direct.attempts.length,0,'Abrir el repaso no inventa intentos.');
  assert.equal(direct.presentations.length,0,'El repaso no agrega una presentación curricular.');
  assert.deepEqual(engine.activeLesson(direct).tasks.map(task=>task.id),selected,'El acceso directo conserva el grupo elegido.');
  let s=engine.openLesson(original,review.id,{reviewTaskIds:selected});
  assert.deepEqual(engine.activeLesson(s).tasks.map(task=>task.id),selected);
  assert.notEqual(s.reviewTaskIds,selected,'La cola guarda una copia estable.');
  s=engine.beginLessonPractice(s);assert.equal(s.presentations.length,0);
  s=engine.recordAnswer({...s,answer:engine.expectedAnswer(catalog.itemFor(review.tasks[3].itemId),review.tasks[3].kind)});
  assert.equal(s.attempts.length,1);assert.equal(s.attempts[0].taskId,selected[0]);assert.equal(feedbackFor(s).outcome,'correct');
  assert.equal(engine.decodeSession(s),s);
  const paused=engine.openLesson(s,'demo.k-row');
  const checkpoint=paused.pausedActivities.find(p=>p.lessonId===review.id);
  assert.deepEqual(checkpoint.reviewTaskIds,selected);
  s=engine.openLesson(engine.decodeSession(JSON.parse(JSON.stringify(paused))),review.id);
  assert.deepEqual(s.reviewTaskIds,selected);assert.equal(s.feedback,'correct');assert.equal(engine.activeAttempt(s).taskId,selected[0]);
  s=engine.nextTask(s);assert.equal(s.taskIndex,1);
  s=engine.recordAnswer({...s,answer:engine.expectedAnswer(catalog.itemFor(review.tasks[1].itemId),review.tasks[1].kind)});
  s=engine.nextTask(s);assert.equal(s.phase,'complete');assert.equal(s.attempts.length,2);
  assert.equal(s.completed.includes(review.id),false,'Cerrar una cola parcial no completa el banco entero.');
  assert.equal(engine.decodeSession(s),s);
  for(const ids of [[],[selected[0],selected[0]],['no-existe'],[1]]) {
    assert.throws(()=>engine.openLesson(original,review.id,{reviewTaskIds:ids}));
    assert.throws(()=>engine.decodeSession({...s,reviewTaskIds:ids}),TypeError);
  }
  assert.throws(()=>engine.openLesson(original,'demo.vowels',{reviewTaskIds:[catalog.lessons[0].tasks[0].id]}));
  assert.throws(()=>engine.decodeSession({...original,reviewTaskIds:[catalog.lessons[0].tasks[0].id]}),TypeError);
  assert.throws(()=>engine.decodeSession({...s,taskIndex:2}),TypeError);
  const badPaused=structuredClone(paused);badPaused.pausedActivities[0].reviewTaskIds=['no-existe'];assert.throws(()=>engine.decodeSession(badPaused),TypeError);
  assert.equal(JSON.stringify(original),originalText);
  const legacy={...original};delete legacy.presentations;
  assert.equal(engine.decodeSession(legacy),legacy);assert.equal(Object.hasOwn(legacy,'reviewTaskIds'),false);
  const largeAttempts=Array.from({length:20_000},(_,index)=>({
    id:`review-session-large-${String(index).padStart(5,'0')}`,at:'2026-10-20T13:00:00.000Z',lessonId:review.id,
    taskId:review.tasks[3].id,itemId:review.tasks[3].itemId,objectiveId:review.tasks[3].objectiveId,kind:review.tasks[3].kind,
    mode:review.tasks[3].mode,answer:'respuesta sintética enviada',outcome:'submitted-for-review',assisted:false,correction:false,round:0,
  }));
  const largeSession={...original,attempts:largeAttempts};
  assert.equal(largeSession.version,1,'La escala de historial conserva Session v1.');
  assert.equal(engine.decodeSession(largeSession),largeSession);
  assert.equal(engine.decodeSession(largeSession).attempts.length,20_000);
  assert.equal(JSON.stringify(engine.decodeSession(largeSession)),JSON.stringify(largeSession),'La decodificación no reescribe ni trunca los 20.000 eventos.');
  console.log(`OK: prefijo 432/432, bancos ${baseline.catalog.reviewBankIds.length}/${baseline.catalog.reviewBankIds.length}, tareas ${Object.values(baseline.hashes.tasksByLesson).reduce((n,rows)=>n+rows.length,0)} por hash, índices legacy 288/1988, negativos append-only y chequeos focales de sesión.`);
} finally {await ssr.close();}
