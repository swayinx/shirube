import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const ids = ['N5.01.1','N5.01.2','N5.01.3','N5.01.4','N5.01.5','N5.02.1','N5.02.2','N5.02.3','N5.02.4','N5.02.5'];
const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const batch = await server.ssrLoadModule('/src/course/n5-communication-batch.ts');
  const teaching = await server.ssrLoadModule('/src/course/n5-communication-teaching.ts');
  const sessionApi = await server.ssrLoadModule('/src/course/session.ts');
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
  const route = await server.ssrLoadModule('/src/course/route.ts');
  const source = batch.n5CommunicationSource;
  const authored = JSON.parse(await readFile('src/course/n5-communication-batch.json', 'utf8'));
  const contentBatches = JSON.parse(await readFile('src/course/content-batches.generated.json', 'utf8'));
  const lessons = source.lessons;
  const tasks = lessons.flatMap(lesson => lesson.tasks);
  const hashIds = ids => createHash('sha256').update(JSON.stringify(ids)).digest('hex');
  const communicationObjectiveIds = new Set(source.objectives.map(objective => objective.id));
  const f12ObjectiveIds = new Set(catalog.objectives.filter(objective => objective.id.startsWith('obj.pattern.f12.')).map(objective => objective.id));
  const n5UsageObjectiveIds = new Set(catalog.didacticUnits.find(unit => unit.id === 'ud.n5.verb-bridge')?.objectiveIds ?? []);
  const n4ObjectiveIds = new Set(catalog.objectives.filter(objective => objective.id.startsWith('obj.pattern.n4sf.')).map(objective => objective.id));
  const appendedReviewObjectiveIds = new Set([...communicationObjectiveIds, ...f12ObjectiveIds, ...n5UsageObjectiveIds, ...n4ObjectiveIds, ...contentBatches.objectives.map(objective => objective.id)]);
  const legacyLessonTaskIds = catalog.lessons.slice(0,110).map(lesson => {
    const oldTaskIds = lesson.tasks.filter(task => !(task.mode === 'review' && appendedReviewObjectiveIds.has(task.objectiveId))).map(task => task.id);
    const addedReviewTaskIds = lesson.tasks.filter(task => task.mode === 'review' && appendedReviewObjectiveIds.has(task.objectiveId)).map(task => task.id);
    assert.deepEqual(lesson.tasks.slice(0, oldTaskIds.length).map(task => task.id), oldTaskIds,
      `Las tareas de repaso de comunicación se agregan después del prefijo de tareas de ${lesson.id}.`);
    assert.ok(addedReviewTaskIds.every(taskId => taskId.startsWith('review.')), `Solo bancos de repaso extienden ${lesson.id}.`);
    return { lessonId: lesson.id, taskIds: oldTaskIds };
  });
  assert.equal(hashIds(catalog.items.slice(0,216).map(item => item.id)), '4cc19c03f31eb25b52c0b66733de65d20e897cba3414f8001bc8432f7e3e64d4', 'Conserva el prefijo persistido de ítems, incluido el ID legacy sin objetivo.');
  assert.equal(hashIds(catalog.objectives.slice(0,296).map(objective => objective.id)), '4eb0dc1ad8b61a9635a47319991a3b1104213569004b66bb47646701b027d2b8', 'Conserva el prefijo persistido de objetivos.');
  assert.equal(hashIds(catalog.lessons.slice(0,110).map(lesson => lesson.id)), 'c40cdf7f7aae1f5d1ae764ac08db9f307bc34e5fbae70d34ecefa30fb9bece6e', 'Conserva el prefijo persistido de 110 lecciones.');
  assert.equal(hashIds(legacyLessonTaskIds), '9f9c4f6d9d84225ead22335805d3783dd12ee92803f568a462d97a6723208977',
    'Conserva por lección los IDs históricos; las revisiones de objetivos nuevos solo se agregan al final de los bancos previos.');
  assert.equal(source.status, 'draft');
  assert.equal(lessons.length, 10);
  assert.equal(tasks.length, 82);
  assert.equal(source.objectives.length, 80);
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length, 'Los diez IDs de lección son únicos.');
  assert.equal(new Set(source.objectives.map(objective => objective.id)).size, source.objectives.length, 'Los IDs de objetivo son únicos.');
  assert.equal(new Set(tasks.map(task => task.id)).size, tasks.length, 'Los IDs de tarea son únicos.');
  assert.equal(hashIds(lessons.map(lesson => lesson.id)), '0df90a177510b8fe9d297659b8f0ade49d66bdccae24a93559313b38b6097ff7', 'Los diez IDs de lección del paquete permanecen estables.');
  assert.equal(hashIds(source.objectives.map(objective => objective.id)), '154c6f7504ee2dfef9d158eec1ce7507edf44404d8466f903096b84888a93d93', 'Los 80 IDs de objetivo del paquete permanecen estables.');
  assert.equal(hashIds(tasks.map(task => task.id)), 'c0153769617b33e52b0cd77741cfd0bade1d41e0742098e0deffe35ab400c222', 'Los 82 IDs de tarea del paquete permanecen estables.');
  assert.deepEqual(lessons.map(lesson => lesson.id), authored.lessons.map(lesson => lesson.id));
  assert.deepEqual(catalog.lessons.slice(110,120).map(lesson => lesson.id), lessons.map(lesson => lesson.id), 'Las diez lecciones nuevas siguen al prefijo persistido de 110.');
  assert.ok(catalog.lessons.slice(0,110).every(lesson => !lesson.id.startsWith('batch.n5.communication.')));
  assert.deepEqual(catalog.didacticUnits.find(unit => unit.id === 'ud.n5.communication').editorialIds, ids.slice(2));
  assert.ok(ids.every(id => catalog.didacticUnits.flatMap(unit => unit.parts).filter(part => part.editorialId === id).length === 1), 'Cada subtema primario aparece exactamente una vez.');
  assert.ok(source.objectives.every(objective => objective.status === 'draft'));
  assert.ok(source.items.every(item => item.review.status === 'draft'));
  assert.ok(source.units.every(unit => unit.cover.status === 'pending-selection' && !unit.cover.mediaId));
  assert.ok(lessons.every(lesson => !lesson.coverMediaId));
  assert.ok(source.units.every(unit => unit.requirements.find(row => row.modality === 'listening')?.status === 'proposed' && unit.requirements.find(row => row.modality === 'speaking')?.status === 'proposed'));
  assert.ok(tasks.every(task => task.mode === 'independent' && task.responseSpec.input === 'keyboard'));
  assert.ok(tasks.filter(task => task.kind === 'short-answer' && task.itemId !== 'pattern.n5.particle-wa').every(task => task.responseSpec.language === 'ja' && task.responseSpec.system === 'free-text'), 'Las variantes multigrafía se declaran como texto japonés libre.');
  assert.ok(tasks.filter(task => task.kind === 'short-answer' && task.itemId === 'pattern.n5.particle-wa').every(task => task.responseSpec.language === 'ja' && task.responseSpec.system === 'hiragana'));
  assert.ok(tasks.filter(task => task.kind === 'short-answer').every(task => task.stimulus && task.prompt && task.acceptedAnswers?.length));
  assert.ok(source.objectives.filter(objective => objective.dimension === 'written-structure-retrieval').every(objective => objective.modality === 'written-production'));
  const namedPresentation = source.items.find(item => item.id === 'pattern.n5.self-name');
  assert.equal(namedPresentation.form, 'わたしはマルシアです', 'El nombre extranjero mantiene la grafía katakana del ejemplo fuente.');
  assert.ok(tasks.filter(task => task.itemId === 'pattern.n5.self-name').every(task => task.stimulus.includes('Marcia') && task.acceptedAnswers?.includes('わたしはマルシアです')));
  assert.ok(tasks.filter(task => task.itemId === 'pattern.n5.self-nihonjin').every(task => task.acceptedAnswers?.includes('にほんじんです') && task.acceptedAnswers?.includes('わたしはにほんじんです')));
  const omittedTask = tasks.find(task => task.itemId === 'pattern.n5.omitted-subject');
  assert.ok(omittedTask.stimulus.includes('amigo/a') && omittedTask.prompt.includes('sin repetir') && omittedTask.acceptedAnswers.length === 1);
  assert.equal(source.items.find(item => item.id === 'pattern.n5.omitted-subject').meaning, 'Es mi amigo/a.');
  const onegaishimasu = catalog.itemFor('word.n5.onegaishimasu');
  assert.ok(sessionApi.matchesMeaning(onegaishimasu, 'por favor'), 'La glosa visible acepta «por favor» como respuesta independiente.');
  assert.ok(sessionApi.matchesMeaning(onegaishimasu, 'se lo pido'), 'La segunda glosa visible también se acepta.');
  assert.equal(teaching.n5CommunicationItemSources['pattern.n5.self-nihonjin'], authored.sourceRefs.find(ref => ref.id === 'source.jpf.irodori.n5-communication-l3').url);
  assert.ok(source.items.every(item => item.source === undefined), 'Las URLs léxicas N5 se mantienen fuera del catálogo inicial.');
  assert.deepEqual(teaching.n5CommunicationItemSources, Object.fromEntries(authored.items.map(item => [item.id, item.source])), 'La proyección diferida conserva la procedencia de cada ítem.');
  assert.equal(teaching.n5CommunicationItemSources['word.n5.donata'], authored.sourceRefs.find(ref => ref.id === 'source.tufs.n5-communication-donata').url);
  assert.equal(teaching.n5CommunicationItemSources['pattern.n5.nani-activity'], authored.sourceRefs.find(ref => ref.id === 'source.tufs.n5-communication-nani').url);
  const reviewSourceTask = tasks.find(task => task.itemId === 'pattern.n5.nani-activity');
  const reviewSourceObjective = catalog.objectives.find(objective => objective.id === reviewSourceTask.objectiveId);
  const unitReview = catalog.lessons.find(lesson => lesson.id === `review.unit.${reviewSourceObjective.unitId}`);
  const generatedReviewTask = unitReview.tasks.find(task => task.objectiveId === reviewSourceTask.objectiveId);
  assert.equal(generatedReviewTask.responseSpec.language, 'ja');
  assert.equal(generatedReviewTask.responseSpec.system, 'free-text', 'El repaso conserva las variantes de escritura declaradas.');
  assert.deepEqual(generatedReviewTask.acceptedAnswers, reviewSourceTask.acceptedAnswers);
  const allowedSupport = new Set(['N5.04.1','N5.04.2','N5.04.4','N5.04.5','F.12.1']);
  const supportIds = source.objectives.flatMap(objective => objective.supportEditorialIds ?? []);
  assert.ok(supportIds.every(id => allowedSupport.has(id)));
  assert.ok(!supportIds.includes('N5.04.3') && !supportIds.includes('F.12.6'));
  assert.ok(authored.sourceRefs.every(ref => ref.accessedAt === '2026-10-17' && ref.claims.length));
  assert.equal(teaching.n5CommunicationTeachingPlans.length, 10);
  for (const lesson of lessons) {
    const plan = teaching.n5CommunicationTeachingPlans.find(entry => entry.lessonId === lesson.id);
    assert.ok(plan?.sourceRefs.length, `Falta plan con fuentes: ${lesson.id}`);
    assert.deepEqual(new Set(plan.steps.flatMap(step => step.introducedObjectiveIds)), new Set(lesson.introducedObjectiveIds));
    for (const task of lesson.tasks) {
      const objective = catalog.objectives.find(entry => entry.id === task.objectiveId);
      assert.ok(objective, `Objetivo de tarea existente: ${task.id}`);
      const taskPathIndex = catalog.learningPathLessonIds.indexOf(lesson.id);
      assert.ok(teaching.n5CommunicationTeachingPlans.some(candidate =>
        catalog.learningPathLessonIds.indexOf(candidate.lessonId) <= taskPathIndex &&
        candidate.steps.some(step => step.introducedObjectiveIds.includes(objective.id) && step.itemIds.includes(objective.itemId))),
      `La enseñanza presenta el objetivo y su ítem antes de la tarea ${task.id}.`);
    }
  }
  assert.ok(catalog.items.some(item => item.id === 'pattern.f07.long-e-o'), 'Se conserva el ítem heredado sin lección/objetivo para mantener el prefijo estable.');
  assert.ok(!catalog.objectives.some(objective => objective.itemId === 'pattern.f07.long-e-o'));
  assert.ok(!catalog.lessons.some(lesson => lesson.tasks.some(task => task.itemId === 'pattern.f07.long-e-o')));
  const firstF07 = catalog.learningPathLessonIds.findIndex(id => id.startsWith('batch.f07.'));
  assert.ok(firstF07 >= 0, 'F.07 conserva su punto de entrada en la ruta persistida.');
  const n5CommunicationLessonIds = lessons.map(lesson => lesson.id);
  const n5Positions = n5CommunicationLessonIds.map(id => catalog.learningPathLessonIds.indexOf(id));
  assert.ok(n5Positions.every(index => index >= 0 && index < firstF07), 'N5 se recomienda antes de F.07, sin cambiar índices de sesión.');
  const buildSessionAfter = lessonIds => {
    const session = sessionApi.freshSession();
    session.presentations = [];
    session.attempts = [];
    for (const lessonId of lessonIds) {
      const lesson = catalog.lessons.find(entry => entry.id === lessonId);
      if (!lesson) continue;
      session.presentations.push({ id: `presentation.${lessonId}`, at: '2026-10-17T10:00:00.000Z', lessonId, source: 'lesson-introduction', objectiveIds: lesson.introducedObjectiveIds });
      for (const task of lesson.tasks.filter(entry => entry.mode === 'independent')) {
        const attempt = { id: `attempt.${task.id}`, at: '2026-10-17T10:01:00.000Z', lessonId, taskId: task.id, itemId: task.itemId, kind: task.kind, mode: task.mode, answer: sessionApi.expectedAnswer(catalog.itemFor(task.itemId), task.kind, task), outcome: 'correct', assisted: false, correction: false, round: 0 };
        if (sessionApi.evaluateAttempt(attempt).outcome === 'correct') session.attempts.push(attempt);
      }
    }
    return session;
  };
  const firstCommunication = catalog.learningPathLessonIds.indexOf('batch.n5.communication.identity');
  const beforeCommunication = buildSessionAfter(catalog.learningPathLessonIds.slice(0, firstCommunication));
  assert.equal(eligibility.eligibilityForLesson('batch.n5.communication.identity', beforeCommunication, { access: 'preview' }).eligible, true, 'Identidad está disponible con sus requisitos previos, antes de completar F.07.');
  const earlyUnit = route.unitRoute('ud.n5.communication', beforeCommunication, { access: 'preview' });
  assert.equal(earlyUnit.access.state, 'available', 'La unidad ofrece las tareas N5 con sus requisitos satisfechos antes de iniciar F.07 completo.');
  assert.equal(earlyUnit.access.eligibleLessonIds.length, 7, 'Siete lecciones de Comunicación inicial quedan disponibles con sus prerrequisitos, antes de iniciar F.07 completo.');
  assert.deepEqual(earlyUnit.access.blockedLessons.map(entry => entry.lessonId), ['batch.n5.communication.ask-meaning']);
  assert.ok(earlyUnit.access.eligibleLessonIds.includes('batch.n5.communication.referents'));
  assert.ok(earlyUnit.access.eligibleLessonIds.includes('batch.n5.communication.questions'));
  const beforeF07 = buildSessionAfter(catalog.learningPathLessonIds.slice(0, firstF07));
  assert.ok(route.unitRoute('ud.n5.communication', beforeF07, { access: 'preview' }).access.eligibleLessonIds.includes('batch.n5.communication.ask-meaning'), 'La última tarea se ofrece tras recuperar vocabulario de idioma N5.01.1, todavía antes de F.07.');
  const syntheticEligibility = lessons.map(lesson => {
    const result = eligibility.eligibilityForLesson(lesson.id, beforeF07, { access: 'preview' });
    assert.equal(result.eligible, true, `El fixture determinista satisface los gates de ${lesson.id}.`);
    return { lessonId: lesson.id, eligible: result.eligible, missingPrerequisitesCount: result.missingPrerequisites.length };
  });
  const emptySession = sessionApi.freshSession();
  const editorialMapping = ids.map(editorialId => {
    const unit = catalog.didacticUnits.find(u => u.parts.some(p => p.editorialId === editorialId));
    assert.ok(unit, `Unidad existente para ${editorialId}`);
    const part = unit.parts.find(p => p.editorialId === editorialId);
    assert.ok(part, `Parte existente para ${editorialId}`);
    const partLessons = part.lessonIds.map(lid => {
      const lesson = catalog.lessons.find(l => l.id === lid);
      assert.ok(lesson, `Lección referenciada existe: ${lid}`);
      return lesson;
    });
    const commLesson = partLessons.find(l => l.id.startsWith('batch.n5.communication.')) ?? partLessons[0];
    const plan = teaching.n5CommunicationTeachingPlans.find(p => p.lessonId === commLesson.id);
    assert.ok(plan, `Plan de enseñanza para ${commLesson.id}`);
    const lessonObjectives = source.objectives.filter(objective => commLesson.introducedObjectiveIds.includes(objective.id));
    const prerequisiteEdges = [...new Map(lessonObjectives.flatMap(objective => objective.prerequisites)
      .map(edge => [`${edge.objectiveId}:${edge.modality}:${edge.relation}`, edge])).values()];
    const gateOnEmpty = eligibility.eligibilityForLesson(commLesson.id, emptySession, { access: 'preview' });
    assert.equal(gateOnEmpty.eligible, false, `${commLesson.id} está bloqueada inicialmente por prerrequisitos.`);
    assert.ok(gateOnEmpty.missingPrerequisites.length > 0, `${commLesson.id} declara requisitos faltantes.`);
    return {
      editorialId,
      unitId: unit.id,
      partId: part.id,
      lessonId: commLesson.id,
      lessonTitle: commLesson.title,
      introducedObjectives: commLesson.introducedObjectiveIds.length,
      objectiveIds: commLesson.introducedObjectiveIds,
      tasks: commLesson.tasks.length,
      taskIds: commLesson.tasks.map(task => task.id),
      taskModes: [...new Set(commLesson.tasks.map(task => `${task.mode}/${task.responseSpec.input}/${task.responseSpec.language}/${task.responseSpec.system}`))],
      prerequisiteEdges,
      modalities: unit.requirements.map(r => r.modality),
      gateStatus: 'blocked-without-prerequisites',
      missingPrerequisitesCount: gateOnEmpty.missingPrerequisites.length,
      teachingSteps: plan.steps.length,
      teachingStepIds: plan.steps.map(step => step.id),
      realStatus: unit.status,
      coverStatus: unit.cover.status,
    };
  });

  assert.ok(lessons.every(lesson => lesson.tasks.every(task => catalog.items.some(item => item.id === task.itemId))), 'Todas las tareas tienen ítems válidos.');
  assert.ok(lessons.every(lesson => lesson.tasks.every(task => catalog.objectives.some(obj => obj.id === task.objectiveId))), 'Todas las tareas tienen objetivos válidos.');
  assert.ok(source.objectives.every(obj => obj.prerequisites.every(prereq => catalog.objectives.some(target => target.id === prereq.objectiveId))), 'Todos los prerrequisitos apuntan a objetivos existentes.');
  process.stdout.write(JSON.stringify({ parts: ids.length, editorialMapping, lessons: lessons.length, items: source.items.length, objectives: source.objectives.length, independentTasks: tasks.length, supportLinks: supportIds.length, earlyEligibleLessons: earlyUnit.access.eligibleLessonIds.length, syntheticFixtureEligibility: syntheticEligibility, covers: 'pending-selection', editorialParts: 'unique', persistedPrefixes: 'exact', sessionVersion: 1 }, null, 2) + '\n');
} finally { await server.close(); }
