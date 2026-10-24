import assert from 'node:assert/strict';
import { createServer } from './lib/check-server.mjs';
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const runtimeCatalog=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const sessionApi=await server.ssrLoadModule('/src/course/session.ts');
  const eligibility=await server.ssrLoadModule('/src/course/eligibility.ts');
  const empty=sessionApi.freshSession();
  const gatedLesson=runtimeCatalog.lessonById.get('demo.vowels');
  const originalRequired=gatedLesson.requiredIntroducedObjectiveIds;
  try {
    gatedLesson.requiredIntroducedObjectiveIds=['obj.kana.ka.kana-decoding'];
    const gated=eligibility.eligibilityForLesson(gatedLesson.id,empty,{access:'preview'});
    assert.equal(gated.eligible,false,'La práctica espera el modelo enseñado en otra lección.');
    assert.ok(gated.missingPrerequisites.some(edge=>edge.objectiveId==='obj.kana.ka.kana-decoding'));
    const presented={...empty,presentations:[{id:'external-model',at:'2026-10-23T12:00:00.000Z',lessonId:'demo.k-row',objectiveIds:['obj.kana.ka.kana-decoding'],source:'lesson-introduction'}]};
    assert.equal(eligibility.eligibilityForLesson(gatedLesson.id,presented,{access:'preview'}).eligible,true,'Ver el modelo externo satisface la presentación, sin pedir acierto.');
    assert.equal(eligibility.learningFacts(presented).independentRecall.length,0,'La presentación no acredita recuperación.');
  } finally {
    if(originalRequired===undefined)delete gatedLesson.requiredIntroducedObjectiveIds;
    else gatedLesson.requiredIntroducedObjectiveIds=originalRequired;
  }

  console.log('OK: la práctica requiere su modelo externo; presentación sin acierto satisface solo exposición.');
} finally {await server.close();}
