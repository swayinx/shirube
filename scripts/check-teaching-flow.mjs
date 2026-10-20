import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {createServer} from 'vite';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const engine=await server.ssrLoadModule('/src/course/session.ts');
  const teaching=await server.ssrLoadModule('/src/course/teaching.ts');
  const payloads=await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const catalog=await server.ssrLoadModule('/src/course/catalog.ts');
  const eligibility=await server.ssrLoadModule('/src/course/eligibility.ts');
  const studyIntroduction=await server.ssrLoadModule('/prototipo-ui/study-introduction.tsx');
  const original=engine.freshSession();const originalText=JSON.stringify(original);
  for(const lesson of catalog.lessons.filter(lesson=>!lesson.review)) {
    const plan=lesson.payloadLoading==='deferred'?(await payloads.loadLessonPayload(lesson.id))?.teachingPlan:teaching.teachingForLesson(lesson.id);
    assert.ok(plan,`Plan síncrono o payload activo ausente: ${lesson.id}`);
    let session={...original,started:true,lessonIndex:catalog.lessons.indexOf(lesson)};
    if(plan.steps.length>1) {
    session=engine.advanceTeaching(session,plan);
    assert.equal(session.presentations.length,0,'Un paso parcial no acredita toda la introducción.');
    assert.equal(session.attempts.length,0);
    assert.equal(session.viewedTeachingStepIds.length,1);
    assert.equal(engine.beginLessonPractice(session,plan),session,'Con cursor nuevo no se saltan pasos.');
    assert.equal(engine.decodeSession(session),session);
    const paused=engine.openLesson(session,lesson.id==='demo.vowels'?'demo.k-row':'demo.vowels');
    const resumed=engine.openLesson(paused,lesson.id);
    assert.equal(resumed.introStepId,session.introStepId);
    assert.deepEqual(resumed.viewedTeachingStepIds,session.viewedTeachingStepIds);
    assert.equal(eligibility.learningFacts(paused).independentRecall.length,0);
    session=resumed;
    }
    for(let step=0;session.phase==='intro'&&step<=plan.steps.length;step++)session=engine.advanceTeaching(session,plan);
    assert.equal(session.phase,'practice');assert.equal(session.presentations.length,1);assert.equal(session.attempts.length,0);
    assert.deepEqual(new Set(session.presentations[0].teachingStepIds),new Set(plan.steps.map(step=>step.id)));
    assert.deepEqual(new Set(session.presentations[0].objectiveIds),new Set(lesson.introducedObjectiveIds));
    assert.equal(engine.decodeSession(session),session);
    assert.deepEqual(JSON.parse(JSON.stringify(engine.decodeSession(JSON.parse(JSON.stringify(session))))),JSON.parse(JSON.stringify(session)));
    assert.equal(eligibility.learningFacts(session).independentRecall.length,0);
    assert.equal(eligibility.eligibilityForLesson(lesson.id,session,{access:'published'}).eligible,false);
    for(const invalid of [
      {...session,introStepId:'step.inexistente'},
      {...session,viewedTeachingStepIds:[plan.steps[0].id,plan.steps[0].id]},
      {...session,presentations:[{...session.presentations[0],teachingStepIds:['step.inexistente']}]},
      {...session,presentations:[{...session.presentations[0],objectiveIds:session.presentations[0].objectiveIds.slice(1)}]},
    ])assert.throws(()=>engine.decodeSession(invalid),TypeError);
  }
  const legacy={...engine.freshSession()};delete legacy.presentations;
  const legacyText=JSON.stringify(legacy);assert.equal(engine.decodeSession(legacy),legacy);
  assert.equal(Object.hasOwn(legacy,'introStepId'),false);assert.equal(JSON.stringify(legacy),legacyText);
  assert.equal(JSON.stringify(original),originalText);
  const reviewIndex=catalog.lessons.findIndex(lesson=>lesson.review);
  const review=engine.advanceTeaching({...original,lessonIndex:reviewIndex});
  assert.equal(review.phase,'practice');assert.equal(review.presentations.length,0);
  const routeLesson=catalog.lessons.find(lesson=>lesson.id==='batch.n5.communication.identity');
  const routeMarkup=renderToStaticMarkup(React.createElement(studyIntroduction.default,{session:original,lesson:routeLesson,access:'preview',canPractice:false,onContinue(){},onPrevious(){}}));
  const routeList=routeMarkup.match(/<h2 class="card-title">Actividades del recorrido<\/h2>[\s\S]*?<ol class="teaching-sequence">([\s\S]*?)<\/ol>/)?.[1];
  assert.ok(routeList,'La introducción presenta una lista explícita de actividades del recorrido.');
  const renderedRouteIds=[...routeList.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(match=>match[1]);
  const expectedRouteIds=catalog.learningPathLessonIds.map(id=>catalog.lessons.find(lesson=>lesson.id===id)).filter(Boolean).map(lesson=>renderToStaticMarkup(React.createElement('li',null,`${lesson.title}${lesson.id===routeLesson.id?' · Estás aquí':''}`)).replace(/^<li>|<\/li>$/g,''));
  assert.deepEqual(renderedRouteIds,expectedRouteIds,'La lista visible usa el orden pedagógico learningPath, no el índice de almacenamiento lessons.');
  console.log(`OK: ${teaching.teachingPlans.length} planes, cursor/checkpoint/recarga, cobertura de presentación real sin aciertos, revisión publicada, legado y repaso sin enseñanza nueva.`);
} finally {await server.close();}
