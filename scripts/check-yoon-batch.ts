import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const batch = await server.ssrLoadModule('/src/course/yoon-batch.ts');
  const session = await server.ssrLoadModule('/src/course/session.ts');
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
  const reviews = await server.ssrLoadModule('/src/course/reviews.ts');
  const fundamentals = await server.ssrLoadModule('/src/course/fundamentals-batch.ts');
  const extension = await server.ssrLoadModule('/src/course/kana-extension.ts');
  const source = JSON.parse(await (await import('node:fs/promises')).readFile('src/course/yoon-batch.json', 'utf8'));
  const report = batch.validateYoonSource();
  assert.equal(report.valid, true, JSON.stringify(report));
  const forms = source.rows.flatMap(row => row.forms);
  const expected = ['きゃ','きゅ','きょ','ぎゃ','ぎゅ','ぎょ','しゃ','しゅ','しょ','じゃ','じゅ','じょ','ちゃ','ちゅ','ちょ','にゃ','にゅ','にょ','ひゃ','ひゅ','ひょ','びゃ','びゅ','びょ','ぴゃ','ぴゅ','ぴょ','みゃ','みゅ','みょ','りゃ','りゅ','りょ'];
  assert.deepEqual(forms, expected, 'Inventario hiragana estándar de 33 formas, sin katakana ni ぢ.');
  assert.equal(new Set(source.units.flatMap(unit => unit.parts.map(part => part.id))).size, 7, 'Siete IDs únicos de parte.');
  assert.deepEqual(source.units.flatMap(unit => unit.parts.map(part => part.editorialId)).sort(), ['F.06.1','F.06.2','F.06.3','F.06.4','F.06.5','F.06.6','F.06.7']);
  assert.ok(source.units.flatMap(unit => unit.parts).every(part => part.sourceHref === 'temario-01-fundamentos.md#F-06'));
  assert.ok(source.units.flatMap(unit => unit.parts).every(part => part.status === 'implemented'));
  assert.ok(source.units.every(unit => unit.status === 'draft'));
  for (const unit of source.units) {
    const modalities = new Set(source.objectives.filter(objective => objective.unitId === unit.id).map(objective => objective.modality));
    for (const requirement of unit.requirements) assert.equal(requirement.status === 'present-demo', modalities.has(requirement.modality), `${unit.id}: modalidad evaluada y declaración coinciden`);
  }
  for (let index = 1; index <= 6; index += 1) {
    const unit = catalog.didacticUnits.find(entry => entry.id === `ud.fund.hiragana.yoon-f06-${index}`);
    assert.equal(unit.cover.status, 'selected-preview');
    assert.equal(unit.cover.mediaId, `cover.reference.thematic.ud.fund.hiragana.yoon-f06-${index}`);
  }
  const yoonContrastUnit = catalog.didacticUnits.find(entry => entry.id === 'ud.fund.hiragana.yoon-f06-7');
  assert.equal(yoonContrastUnit.cover.status, 'pending-selection');
  assert.equal(yoonContrastUnit.cover.mediaId, undefined);
  assert.ok(source.lessons.every(lesson => lesson.status === 'draft' && !lesson.coverMediaId));
  assert.ok(source.sourceRefs.every(ref => ref.accessedAt === '2026-10-17'));
  const lexical = source.items.filter(item => item.id.startsWith('word.'));
  assert.deepEqual(lexical.map(item => item.form), ['しゃしん','しゅみ']);
  const marugoto = source.sourceRefs.find(ref => ref.id === 'source.jpf.marugoto-yoon-lexicon');
  assert.ok(marugoto.claims.some(claim => claim.includes('p. 4') && claim.includes('しゃしん') && claim.includes('しゅみ')));

  const yoonLessons = source.lessons.filter(lesson => /^batch\.yoon\.f06-[1-5]$/u.test(lesson.id));
  const yoonItems = source.items.filter(item => item.id.startsWith('kana.'));
  assert.equal(yoonItems.length, 33);
  assert.ok(yoonLessons.every(lesson => forms.filter(form => lesson.items.some(id => catalog.itemFor(id).form === form)).every(form =>
    lesson.tasks.some(task => catalog.itemFor(task.itemId).form === form && task.kind === 'reading' && task.mode === 'independent'))), 'Las 33 formas tienen recuperación independiente de lectura.');
  assert.equal(source.objectives.filter(objective => objective.itemId.startsWith('kana.') && objective.dimension === 'written-form-production').length, 0, 'La conversión del romaji visible no se acredita como recuerdo ortográfico independiente.');
  assert.ok(source.lessons.filter(lesson => /^batch\.yoon\.f06-[1-5]$/u.test(lesson.id)).every(lesson => lesson.tasks.every(task => task.kind === 'reading' && task.responseSpec.input === 'keyboard')));
  assert.ok(source.lessons.find(lesson => lesson.id === 'batch.yoon.f06-2-application').tasks.every(task => task.mode !== 'guided' || task.kind === 'reading'));
  assert.ok(source.items.filter(item => item.id.startsWith('kana.')).every(item => !item.componentIds), 'No representa ゃ/ゅ/ょ grandes como componentes equivalentes.');
  assert.deepEqual(source.supportItemIds, ['kana.ku','kana.gu','kana.te','kana.de'], 'Los ítems excluidos se resuelven desde el catálogo canónico, sin duplicarlos.');

  const f66 = source.lessons.find(lesson => lesson.id === 'batch.yoon.f06-6');
  const f66Answers = new Map<string, string[]>(f66.tasks.map(task => [task.itemId, task.acceptedAnswers]));
  assert.deepEqual([...f66Answers.keys()].sort(), ['kana.de','kana.gu','kana.ku','kana.sha','kana.kya','kana.te'].sort());
  for (const itemId of ['kana.ku','kana.gu']) assert.ok((f66Answers.get(itemId) ?? []).some(answer => ['u','vocal u','う'].includes(answer)));
  for (const itemId of ['kana.te','kana.de']) assert.ok((f66Answers.get(itemId) ?? []).some(answer => ['e','vocal e','え'].includes(answer)));
  assert.ok((f66Answers.get('kana.kya') ?? []).some(answer => ['i','vocal i','い'].includes(answer)));
  assert.ok((f66Answers.get('kana.sha') ?? []).some(answer => answer.includes('pequeño')));
  const f67 = source.lessons.find(lesson => lesson.id === 'batch.yoon.f06-7');
  assert.equal(f67.tasks.length, 3);
  assert.equal(new Set(f67.tasks.map(task => task.objectiveId)).size, 3, 'Tamaño, lectura y mora generan objetivos/repasos separados.');
  assert.ok(f67.tasks.some(task => task.acceptedAnswers.includes('1 / 2')));
  assert.ok(f67.tasks.some(task => task.acceptedAnswers.includes('kya / kiya')));
  const contrastReading = f67.tasks.find(task => task.acceptedAnswers.includes('kya / kiya'));
  assert.deepEqual(contrastReading.responseSpec, {language:'ja',system:'romaji',input:'keyboard'}, 'La consigna romaji declara su idioma y sistema.');
  const contrastReview = catalog.lessons.find(lesson => lesson.id === 'review.unit.ud.fund.hiragana.yoon-f06-7').tasks.find(task => task.objectiveId === contrastReading.objectiveId);
  assert.deepEqual(contrastReview.responseSpec, contrastReading.responseSpec, 'El repaso conserva la respuesta declarada.');
  assert.throws(() => catalog.validateTaskContract({...contrastReview,responseSpec:{language:'ja',system:'free-text',input:'keyboard'}}));
  assert.ok(f67.tasks.some(task => task.acceptedAnswers.includes('きゃ')));
  assert.ok(f66.tasks.every(task => task.kind === 'short-answer' && task.acceptedAnswers.length > 0));

  const objectiveMap = new Map(catalog.objectives.map(objective => [objective.id, objective]));
  const reachable = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const objective of catalog.objectives) if (!reachable.has(objective.id) && objective.prerequisites.every(edge => reachable.has(edge.objectiveId))) {
      reachable.add(objective.id); changed = true;
    }
  }
  for (const objective of source.objectives) for (const edge of objective.prerequisites) assert.ok(reachable.has(edge.objectiveId), `${objective.id} prerequisite reachable: ${edge.objectiveId}`);
  assert.ok(source.objectives.every(objective => objectiveMap.has(objective.id)));

  const baseIds = ['kana.a','kana.i','kana.u','kana.e','kana.o','kana.ka','kana.ki','kana.ku','kana.ke','kana.ko','word.ie','word.ao','word.ai','word.kao','word.koe','word.ike'];
  const oldLessonIds = ['demo.vowels','demo.vowel-words','demo.review-vowels','demo.k-row','demo.k-words','demo.review-mixed'];
  assert.deepEqual(catalog.items.slice(0,baseIds.length).map(item=>item.id),baseIds,'Legacy item order and IDs remain intact.');
  assert.deepEqual(catalog.lessons.slice(0,oldLessonIds.length).map(lesson=>lesson.id),oldLessonIds,'Legacy lesson order and IDs remain intact.');
  const oldUnits = [...catalog.didacticUnits.slice(0, 3), ...fundamentals.batchUnits, ...extension.kanaExtensionUnits];
  const oldUnitIds = oldUnits.map(unit => `review.unit.${unit.id}`);
  const priorUnitCount = oldUnits.length - extension.kanaExtensionUnits.length;
  const expectedPrefix = [
    ...oldLessonIds.slice(0,6), ...fundamentals.batchLessons.map(lesson=>lesson.id),
    ...oldUnitIds.slice(0,priorUnitCount), 'review.all-introduced',
    ...extension.kanaExtensionLessons.map(lesson=>lesson.id), ...oldUnitIds.slice(priorUnitCount),
  ];
  assert.equal(expectedPrefix.length,75,'El mapa de cursos previos se reconstruye desde sus catálogos.');
  assert.deepEqual(catalog.lessons.slice(0,75).map(lesson=>lesson.id),expectedPrefix,'Los 75 índices de lección anteriores permanecen intactos.');
  const expectedNinety=[...expectedPrefix,...source.lessons.map(lesson=>lesson.id),...source.units.map(unit=>`review.unit.${unit.id}`)];
  assert.equal(expectedNinety.length,90);
  assert.deepEqual(catalog.lessons.slice(0,90).map(lesson=>lesson.id),expectedNinety,'Los 90 índices persistidos previos permanecen intactos con N5 añadido después.');
  assert.deepEqual(catalog.lessons.slice(75,77).map(lesson=>lesson.id),source.lessons.slice(0,2).map(lesson=>lesson.id),'Los índices 76–77 conservan las dos primeras lecciones yōon en su orden previo.');
  const persistedAt89={...session.freshSession(),started:true,lessonIndex:89,phase:'practice'};
  assert.equal(session.decodeSession(persistedAt89).lessonIndex,89,'Una sesión v1 guardada en la posición 89 sigue decodificándose sin migración.');
  const persistedAt60 = {...session.freshSession(),started:true,lessonIndex:60,phase:'practice'};
  assert.equal(session.decodeSession(persistedAt60).lessonIndex,60,'Una sesión v1 guardada en una posición anterior se decodifica sin migración.');
  assert.equal(catalog.catalogVersion,'shirube-course-demo-v2');
  assert.deepEqual(catalog.learningPathLessonIds.filter(id => source.learningPathLessonIds.includes(id)),source.learningPathLessonIds);
  assert.equal(source.learningPathLessonIds.indexOf('batch.yoon.f06-2-application'),source.learningPathLessonIds.indexOf('batch.yoon.f06-2')+1);

  const short = f66.tasks.find(task => task.itemId === 'kana.ku');
  const current = catalog.lessons.find(lesson => lesson.id === f66.id).tasks.find(task => task.id === short.id);
  let attemptSession = session.beginLessonPractice(session.openLesson(session.freshSession(),f66.id,{taskIndex:f66.tasks.findIndex(task=>task.id===short.id)}));
  attemptSession = {...attemptSession,answer:short.acceptedAnswers[0]};
  attemptSession = session.recordAnswer(attemptSession, false, catalog.itemFor(short.itemId), short);
  assert.equal(attemptSession.attempts.at(-1).outcome,'correct','La respuesta conceptual declarada se evalúa exactamente.');
  attemptSession = session.nextTask(attemptSession);
  const reviewSession = {...session.freshSession(),completed:[f66.id]};
  const overview = reviews.reviewOverview(reviewSession,{access:'preview',now:'2026-10-17T12:00:00.000Z',unitId:'ud.fund.hiragana.yoon-f06-6'});
  assert.ok(overview.available.flatMap(group=>group.tasks).some(task=>task.taskId===`review.${short.objectiveId}`));
  const generated = catalog.lessons.find(lesson=>lesson.id==='review.unit.ud.fund.hiragana.yoon-f06-6').tasks.find(task=>task.objectiveId===short.objectiveId);
  assert.deepEqual(generated.acceptedAnswers,short.acceptedAnswers);
  assert.equal(generated.prompt,short.prompt);
  assert.equal(current.kind,'short-answer');
  assert.equal(catalog.validateTaskContract(current),undefined);
  assert.ok(source.objectives.every(objective => objective.status === 'draft'));
  const teaching = await server.ssrLoadModule('/src/course/teaching.ts');
  assert.equal(teaching.validateTeaching().valid, true, teaching.validateTeaching().errors.join('; '));
  assert.equal(teaching.teachingPlans.filter(plan => plan.lessonId.startsWith('batch.yoon.')).length, 8, 'Enseñanza para las siete partes y la aplicación léxica.');
  const published = eligibility.eligibilityForLesson(f66.id,session.freshSession(),{access:'published'});
  assert.equal(published.eligible,false,'Contenido draft bloqueado en acceso publicado.');
  assert.ok(published.reasons.some(reason=>reason.includes('Publicación bloqueada')));
  process.stdout.write(`${JSON.stringify({...report.counts,parts:7,legacy:'stable',forms:33,conceptualQuestions:9,reachability:'ok',review:'generated with declared answers',published:'blocked',covers:'6/7 unit previews and 7/8 lesson scenes assigned'},null,2)}\n`);
} finally { await server.close(); }
