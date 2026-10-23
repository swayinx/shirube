import assert from 'node:assert/strict';
import { createServer } from './lib/check-server.mjs';

// Datos sintéticos del proceso Node; no se abre el guardado de ningún navegador.
const server=await createServer({configFile:false,logLevel:'silent',appType:'custom',server:{middlewareMode:true}});
try {
  const catalog=await server.ssrLoadModule('/src/course/catalog.ts');
  const runtimeCatalog=await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const engine=await server.ssrLoadModule('/src/course/session.ts');
  const {courseOverview,prerequisiteDetails}=await server.ssrLoadModule('/src/course/overview.ts');
  const empty=engine.freshSession();
  const original=JSON.stringify(empty);
  const initial=courseOverview(empty);
  assert.equal(initial.next.lessonId,catalog.lessons[0].id);
  assert.equal(initial.started,false);
  assert.equal(initial.counts.attempts,0);
  assert.equal(initial.counts.practicedObjectives,0);
  assert.equal(initial.counts.independentCorrectObjectives,0);
  assert.equal(initial.previewItems.length,catalog.lessons[0].items.length);
  assert.equal(initial.counts.courseUnits,catalog.didacticUnits.length);
  assert.equal(initial.counts.courseLessons,catalog.lessons.filter(lesson=>!lesson.review).length);
  assert.equal(initial.counts.courseReviews,catalog.lessons.filter(lesson=>lesson.review).length);
  assert.equal(JSON.stringify(empty),original,'Inicio no genera actividad ni modifica la sesión.');

  const presented=engine.beginLessonPractice(empty);
  const guided=engine.recordAnswer({...presented,answer:catalog.items.find(item=>item.id===catalog.lessons[0].tasks[0].itemId).reading});
  const supported=courseOverview(guided);
  assert.equal(supported.counts.practicedObjectives,1);
  assert.equal(supported.counts.independentCorrectObjectives,0);
  assert.equal(supported.counts.introducedObjectives,catalog.lessons[0].introducedObjectiveIds.length);
  assert.equal(supported.next.kind,'resume');
  assert.equal(supported.target.id,catalog.lessons[0].id);
  assert.deepEqual(courseOverview(guided),supported);

  const independentTasks=catalog.lessons[0].tasks.map((task,index)=>({task,index})).filter(({task})=>task.mode==='independent');
  let recovered={...presented,attempts:[]};
  for(const {task,index} of independentTasks){
    recovered=engine.recordAnswer({...recovered,feedback:null,taskIndex:index,answer:engine.expectedAnswer(catalog.itemFor(task.itemId),task.kind)});
  }
  recovered={...recovered,feedback:null,phase:'complete',completed:[catalog.lessons[0].id]};
  const ready=courseOverview(recovered);
  assert.equal(ready.counts.independentCorrectObjectives,independentTasks.length);
  assert.equal(ready.next.lessonId,'demo.vowel-words');
  assert.equal(ready.candidates.every(({availability})=>availability.eligible),true);
  assert.equal(ready.candidates.some(({lesson})=>lesson.review),false,'Un repaso no se sugiere antes de presentar sus palabras.');

  const revisedSource=runtimeCatalog.lessons.flatMap(lesson=>lesson.tasks.map(task=>({lesson,task})))
    .find(({lesson,task})=>!lesson.review&&task.evidenceRevision===2&&task.mode==='independent'&&task.kind==='short-answer');
  assert.ok(revisedSource,'Inicio tiene disponible una tarea versionada para el fixture.');
  const versionedAttempt={id:'overview-obsolete-revision',at:'2026-10-15T12:00:00.000Z',lessonId:revisedSource.lesson.id,
    taskId:revisedSource.task.id,itemId:revisedSource.task.itemId,objectiveId:revisedSource.task.objectiveId,kind:revisedSource.task.kind,
    mode:revisedSource.task.mode,answer:'respuesta',outcome:'correct',assisted:false,correction:false,round:0};
  const obsoleteOverview=courseOverview({...empty,attempts:[versionedAttempt]});
  assert.equal(obsoleteOverview.counts.independentCorrectAttempts,0,'Inicio no atribuye al estímulo actual un acierto de la revisión anterior.');
  const currentOverview=courseOverview({...empty,attempts:[{...versionedAttempt,id:'overview-current-revision',evidenceRevision:2}]});
  assert.equal(currentOverview.counts.independentCorrectAttempts,1,'Inicio conserva el conteo del acierto con revisión vigente.');

  const mutableOverviewSession=engine.freshSession();
  courseOverview(mutableOverviewSession);
  mutableOverviewSession.completed.push(catalog.lessons[0].id);
  mutableOverviewSession.attempts.push({...versionedAttempt,id:'overview-same-session-mutation',evidenceRevision:2});
  const afterSessionMutation=courseOverview(mutableOverviewSession);
  assert.equal(afterSessionMutation.counts.completedLessons,1,'Inicio vuelve a leer completados mutados en la misma sesión.');
  assert.equal(afterSessionMutation.counts.independentCorrectAttempts,1,'Inicio vuelve a evaluar intentos añadidos a la misma lista.');

  const failed=engine.recordAnswer({...presented,taskIndex:independentTasks[0].index,answer:'respuesta incorrecta'});
  const nextAfterFailure=courseOverview({...failed,feedback:null,phase:'complete',completed:[catalog.lessons[0].id]});
  assert.equal(nextAfterFailure.next.kind,'learn','Un fallo conserva evidencia pendiente sin bloquear otros contenidos elegibles.');
  assert.equal(nextAfterFailure.counts.independentCorrectObjectives,0);
  assert.equal(nextAfterFailure.counts.completedLessons,1,'Recorrido realizado se conserva separado de recuperación.');
  const missing=prerequisiteDetails(nextAfterFailure.targetEligibility.missingPrerequisites);
  assert.ok(missing.every(requirement=>requirement.form&&requirement.label&&requirement.lessonId));
  assert.equal(courseOverview(empty,{access:'published'}).targetEligibility.eligible,false);
  assert.equal(courseOverview(guided,{access:'published'}).next.kind,'blocked');

  const legacy={...guided};delete legacy.presentations;
  const legacyOriginal=JSON.stringify(legacy);
  courseOverview(legacy);
  assert.equal(JSON.stringify(legacy),legacyOriginal,'Proyectar legado no fabrica fechas.');
  const title=runtimeCatalog.lessons[0].title;
  try {
    runtimeCatalog.lessons[0].title='Título de catálogo modificado en fixture';
    assert.equal(courseOverview(empty).target.title,runtimeCatalog.lessons[0].title);
  } finally {runtimeCatalog.lessons[0].title=title;}
  console.log('OK: Inicio deriva catálogo/evidencia, conserva sesión/legado, filtra aciertos de revisiones antiguas, separa apoyo de recuperación, explica bloqueos y respeta publicación.');
} finally {await server.close();}
