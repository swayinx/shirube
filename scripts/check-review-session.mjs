import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const engine=await server.ssrLoadModule('/src/course/session.ts');
  const catalog=await server.ssrLoadModule('/src/course/catalog.ts');
  const {feedbackFor}=await server.ssrLoadModule('/prototipo-ui/beginner-input.ts');
  const original=engine.freshSession();const originalText=JSON.stringify(original);
  const review=catalog.lessons.find(lesson=>lesson.id==='demo.review-vowels');
  const selected=[review.tasks[3].id,review.tasks[1].id];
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
  console.log('OK: cola parcial estable, orden/feedback/evidencia reales, pausa/recarga/decodificación, banco no completado por subconjunto, legado intacto.');
} finally {await server.close();}
