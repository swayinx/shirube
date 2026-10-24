import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from './lib/check-server.mjs';

const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const payloads=await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const catalog=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const study=await server.ssrLoadModule('/prototipo-ui/study-introduction.tsx');
  const lesson=catalog.lessons.find(candidate=>candidate.id==='demo.vowels');
  const payload=payloads.requireLessonPayload(await payloads.loadLessonPayload(lesson.id),lesson.id);
  const plan=payload.teachingPlan;
  assert.ok(plan,'La lección seleccionada tiene plan didáctico verificado.');
  assert.equal(payload.lessonId,lesson.id);
  assert.ok(plan.steps.every(step=>step.itemIds.every(id=>payload.items.some(item=>item.id===id))),
    'Los modelos proceden del payload individual.');
  assert.equal(await payloads.loadLessonPayload('lesson.inexistente'),undefined);
  assert.throws(()=>payloads.requireLessonPayload(undefined,'lesson.inexistente'),RangeError);

  const common={session:{...((await server.ssrLoadModule('/src/course/session.ts')).freshSession()),introStepId:plan.steps.at(-1).id,teachingRevisionPending:true},lesson,access:'preview',canPractice:true,onContinue(){},onPrevious(){}};
  const loading=renderToStaticMarkup(React.createElement(study.default,common));
  assert.match(loading,/Cargando explicación/);
  assert.doesNotMatch(loading,/Empezar práctica/,'Sin payload no se ofrece empezar.');
  const markup=renderToStaticMarkup(React.createElement(study.StudyIntroductionView,{...common,payload,plan}));
  assert.match(markup,/Actualizamos esta explicación/,'La revisión docente pendiente sigue visible.');
  assert.match(markup,/Primero practicarás/,'La nota usa el payload verificado.');
  assert.match(markup,/Empezar práctica/);
  assert.match(markup,/Anterior/);
  assert.match(markup,/Nota, modalidades y fuentes/);
  assert.match(markup,/Actividades del recorrido/);
  console.log('OK: carga/hash de payload seleccionado, ausencia explícita, bloqueo durante carga y presentación desde plan/modelos/notas verificados.');
} finally { await server.close(); }
