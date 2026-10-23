import assert from 'node:assert/strict';
import { createServer } from './lib/check-server.mjs';

// Sesiones sintéticas en memoria: no se accede al navegador ni a datos del usuario.
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const {lessons,itemFor}=await server.ssrLoadModule('/src/course/catalog.ts');
  const engine=await server.ssrLoadModule('/src/course/session.ts');
  const {feedbackFor,convertBeginnerEdit,finalizeBeginnerAnswer}=await server.ssrLoadModule('/prototipo-ui/beginner-input.ts');
  const {learningFacts}=await server.ssrLoadModule('/src/course/eligibility.ts');
  const f07Lesson=lessons.find(lesson=>lesson.reference==='F.07.7');
  const f07TaskIndex=f07Lesson.tasks.findIndex(task=>task.itemId==='word.shashin');
  const f07Task=f07Lesson.tasks[f07TaskIndex];
  let kanaDraft=engine.beginLessonPractice(engine.openLesson(engine.freshSession(),f07Lesson.id,{taskIndex:f07TaskIndex}));
  let kanaAnswer='',pendingLatin;
  for(const character of 'shashin') {
    const next=kanaAnswer+character;
    const edit=convertBeginnerEdit(kanaAnswer,next,next.length,next.length,f07Task,'insertText',false,pendingLatin);
    kanaAnswer=edit.value;pendingLatin=edit.pendingLatin;
  }
  assert.equal(kanaAnswer,'しゃしn');
  assert.deepEqual(pendingLatin,{start:3,text:'n'});
  kanaDraft={...kanaDraft,answer:kanaAnswer,pendingLatin};
  assert.deepEqual(engine.decodeSession(JSON.parse(JSON.stringify(kanaDraft))).pendingLatin,pendingLatin,'El buffer japonés de una respuesta breve activa sobrevive a guardar/recargar.');
  const pausedKana=engine.openLesson(kanaDraft,'demo.vowels');
  assert.deepEqual(pausedKana.pausedActivities[0].pendingLatin,pendingLatin,'La pausa conserva el buffer de segmentación.');
  assert.deepEqual(engine.decodeSession(JSON.parse(JSON.stringify(pausedKana))).pausedActivities[0].pendingLatin,pendingLatin,'El checkpoint kana sobrevive al decodificar la sesión pausada.');
  const resumedKana=engine.openLesson(engine.decodeSession(JSON.parse(JSON.stringify(pausedKana))),f07Lesson.id);
  const finalizedKana=finalizeBeginnerAnswer(resumedKana.answer,f07Task,resumedKana.pendingLatin);
  assert.equal(finalizedKana,'しゃしん','Enter finaliza la última mora romana pendiente en kana.');
  assert.equal(engine.decodeSession(JSON.parse(JSON.stringify({...resumedKana,answer:finalizedKana,pendingLatin:undefined}))).answer,finalizedKana,'La respuesta finalizada se conserva al reabrir.');
  let s=engine.beginLessonPractice(engine.freshSession());
  while(s.phase==='practice') {
    const task=lessons[s.lessonIndex].tasks[s.taskIndex];
    s=engine.nextTask(engine.recordAnswer({...s,answer:engine.expectedAnswer(itemFor(task.itemId),task.kind)}));
  }
  s=engine.beginLessonPractice(engine.openLesson(s,'demo.vowel-words'));
  s={...s,answer:'いk',pendingLatin:{start:1,text:'k'},helpUsed:true,correctionUsed:true};
  const original=JSON.stringify(s);
  const wordsRound=s.round;
  const earlierAttempts=structuredClone(s.attempts);
  s=engine.openLesson(s,'demo.k-row');
  assert.equal(JSON.stringify(s.pausedActivities[0].pendingLatin),JSON.stringify({start:1,text:'k'}));
  assert.equal(s.pausedActivities[0].answer,'いk');
  s=engine.recordAnswer({...engine.beginLessonPractice(s),answer:'ka'});
  const kRound=s.round;
  const kFeedback=s.feedback;
  const presentations=s.presentations.length;
  s=engine.openLesson(s,'demo.vowel-words');
  assert.equal(s.answer,'いk');assert.deepEqual(s.pendingLatin,{start:1,text:'k'});
  assert.equal(s.helpUsed,true);assert.equal(s.correctionUsed,true);assert.equal(s.round,wordsRound);
  assert.equal(s.presentations.length,presentations,'Restaurar práctica no inventa otra presentación.');
  s=engine.recordAnswer({...s,answer:'いえ',pendingLatin:undefined});
  const lastWordAttempt=s.attempts.at(-1);
  s=engine.openLesson(s,'demo.k-row');
  assert.equal(s.feedback,kFeedback);assert.equal(s.round,kRound);
  assert.equal(s.attempts.at(-1).id,lastWordAttempt.id,'Restaurar resultado no reordena eventos.');
  assert.deepEqual(s.attempts.slice(0,earlierAttempts.length),earlierAttempts);
  assert.equal(engine.activeAttempt(s).lessonId,'demo.k-row');
  assert.equal(feedbackFor(s).expected,'ka');assert.equal(feedbackFor(s).title,'Correcto con apoyo');
  assert.equal(engine.decodeSession(s),s);
  assert.deepEqual(engine.decodeSession(JSON.parse(JSON.stringify(s))),JSON.parse(JSON.stringify(s)));
  assert.equal(engine.openLesson(s,'demo.k-row'),s,'Abrir la actividad actual no reinicia.');
  assert.throws(()=>engine.openLesson(s,'inexistente'),RangeError);
  assert.throws(()=>engine.openLesson(s,'demo.vowels',{taskIndex:999}),RangeError);
  assert.equal(JSON.parse(original).answer,'いk');
  for(const alter of [
    value=>value.pausedActivities.push(structuredClone(value.pausedActivities[0])),
    value=>value.pausedActivities[0].lessonId='inexistente',
    value=>value.pausedActivities[0].lessonId=lessons[value.lessonIndex].id,
    value=>value.pausedActivities[0].taskIndex=999,
    value=>value.pausedActivities[0].feedback='wrong',
    value=>value.pausedActivities[0].round=999,
    value=>{value.pausedActivities[0].answer='いk';value.pausedActivities[0].pendingLatin={start:0,text:'k'};},
  ]) {
    const invalid=structuredClone(s);alter(invalid);assert.throws(()=>engine.decodeSession(invalid),TypeError);
  }
  const legacy={...engine.freshSession(),started:true,phase:'practice'};
  delete legacy.presentations;
  const legacyText=JSON.stringify(legacy);
  const pausedLegacy=engine.openLesson(legacy,'demo.k-row');
  assert.equal(pausedLegacy.presentations,undefined);
  assert.ok(learningFacts(pausedLegacy).introduced.some(fact=>fact.lessonId==='demo.vowels'&&fact.source==='legacy-sin-fecha'&&!fact.at));
  assert.equal(JSON.stringify(legacy),legacyText);
  assert.equal(engine.decodeSession(legacy),legacy);
  assert.equal(Object.hasOwn(legacy,'pausedActivities'),false,'Validar legado no inserta checkpoints.');
  console.log('OK: cambiar/reanudar preserva respuesta, buffer, ayuda, corrección, resultado, ronda y eventos; valida checkpoints y legado sin fechas inventadas.');
} finally {await server.close();}
