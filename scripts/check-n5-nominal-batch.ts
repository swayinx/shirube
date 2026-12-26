import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, cacheDir: '/tmp/shirube-n5-guardrails-vite-cache', logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const [catalog, eligibility, sessionApi, route] = await Promise.all([
    server.ssrLoadModule('/src/course/catalog.ts'),
    server.ssrLoadModule('/src/course/eligibility.ts'),
    server.ssrLoadModule('/src/course/session.ts'),
    server.ssrLoadModule('/src/course/route.ts'),
  ]);
  const batch = JSON.parse(await readFile('src/course/n5-nominal-batch.json', 'utf8'));
  const editorialIndex = JSON.parse(await readFile('src/generated/curriculum-index.json', 'utf8'));
  const source = await server.ssrLoadModule('/src/course/n5-nominal-batch.ts');
  assert.equal(batch.status, 'draft');
  assert.deepEqual(batch.units.flatMap(unit => unit.parts.map(part => part.editorialId)), ['N5.01.1', 'N5.01.2']);
  assert.ok(editorialIndex.every(chapter => chapter.subtopicCount === chapter.subtopics.length));
  assert.deepEqual(editorialIndex.find(chapter => chapter.id === 'N5.01').subtopics, ['N5.01.1','N5.01.2','N5.01.3','N5.01.4','N5.01.5']);
  assert.ok(batch.units.every(unit => unit.parts.every(part => part.sourceHref === 'temario-02-n5-n4.md#N5-01' && part.status === 'partial')));
  for (const unit of batch.units) {
    const projected = catalog.didacticUnits.find(candidate => candidate.id === unit.id);
    assert.equal(projected.cover.status, 'selected-preview');
    assert.equal(projected.cover.mediaId, `cover.reference.thematic.${unit.id}`);
  }
  assert.deepEqual(batch.sourceRefs.map(ref => ref.url), [
    'https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L03_au.pdf',
    'https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterActivitiesVocabularyIndex2_EN.pdf',
    'https://marugoto.jpf.go.jp/assets/docs/teacher/resource/starter_c/starter_competences_teachers_notes_JP.pdf',
  ]);
  assert.deepEqual(batch.items.filter(item => item.id.startsWith('word.n5.')).map(item => item.form), ['がくせい','かいしゃいん','せんせい']);
  assert.match(batch.items.find(item => item.id === 'word.n5.sensei').context, /otra persona/u);
  assert.ok(batch.lessons.find(lesson => lesson.id.endsWith('.title')).tasks.every(task => task.itemId === 'word.n5.sensei'));
  assert.ok(batch.lessons.every(lesson => lesson.tasks.every(task => task.kind === 'meaning' || task.responseSpec.system === 'hiragana')));
  assert.ok(batch.lessons.find(lesson => lesson.id === 'batch.n5.nominal.identity').tasks.every(task => task.prompt.includes('tema explícito')));
  const polaritySource = batch.lessons.find(lesson => lesson.id === 'batch.n5.nominal.polarity');
  assert.deepEqual(new Set(polaritySource.tasks.map(task => task.itemId)), new Set([
    'pattern.n5.self-gakusei','pattern.n5.self-kaishain','pattern.n5.negative-gakusei','pattern.n5.negative-kaishain','pattern.n5.question-gakusei','pattern.n5.question-kaishain',
  ]), 'Afirmación, negación y pregunta contrastan los dos roles.');
  assert.ok(batch.teachingPlans.find(plan => plan.lessonId === 'batch.n5.nominal.identity').steps.some(step => step.paragraphs.some(text => /wa convierte a わ/u.test(text) && /ha para obtener は/u.test(text))));
  assert.ok(batch.lessons.flatMap(lesson => lesson.tasks).every(task => task.kind !== 'short-answer'));
  assert.equal(batch.items.filter(item => item.forms).length, 2);
  assert.ok(batch.items.filter(item => item.forms).every(item => item.readings === undefined), 'Las formas escritas alternativas no se convierten en lecturas de la forma visible.');
  assert.deepEqual(batch.items.find(item => item.id === 'pattern.n5.negative-gakusei').forms, ['わたしはがくせいではありません']);
  assert.ok(batch.objectives.filter(objective => objective.unitId === 'ud.n5.nominal.identity' && objective.itemId.startsWith('pattern.')).every(objective =>
    objective.prerequisites.some(edge => edge.objectiveId === 'obj.word.n5.gakusei.lexical-meaning-retrieval' || edge.objectiveId === 'obj.word.n5.kaishain.lexical-meaning-retrieval')));
  assert.ok(batch.objectives.filter(objective => objective.itemId.startsWith('word.n5.')).every(objective =>
    objective.prerequisites.every(edge => edge.objectiveId.startsWith('obj.kana.'))), 'El apoyo léxico solo depende de kana ya existentes, nunca del objetivo nuevo.');
  const report = catalog.validateCatalog();
  assert.equal(report.valid, true, JSON.stringify(report.missingReferences));
  const identityUnit = catalog.didacticUnits.find(unit => unit.id === 'ud.n5.nominal.identity');
  const identityPart = identityUnit.parts[0];
  const originalPart = structuredClone(identityPart);
  const originalEditorialIds = [...identityUnit.editorialIds];
  identityPart.sourceHref = 'temario-02-n5-n4.md#N4-01';
  assert.ok(catalog.validateCatalog().missingReferences.some(ref => ref.includes('invalid-part')), 'Rechaza ID N5 con enlace fuente N4.');
  Object.assign(identityPart, originalPart);
  identityPart.editorialId = 'N4.01.1';
  identityPart.sourceHref = 'temario-02-n5-n4.md#N5-01';
  identityUnit.editorialIds = ['N4.01.1'];
  assert.ok(catalog.validateCatalog().missingReferences.some(ref => ref.includes('invalid-part')), 'Rechaza ID N4 con enlace fuente N5.');
  Object.assign(identityPart, originalPart);
  identityUnit.editorialIds = originalEditorialIds;
  identityPart.editorialId = 'N5.01.3';
  assert.ok(catalog.validateCatalog().missingReferences.some(ref => ref.includes('editorial-parts-mismatch') || ref.includes('invalid-part')), 'Rechaza enlace a un subtema hermano distinto del declarado.');
  Object.assign(identityPart, originalPart);
  assert.equal(eligibility.validateLearningPath().valid, true);
  assert.equal(source.n5NominalSource.lessons.length, 4);
  assert.ok(catalog.lessons.every(lesson => !lesson.id.startsWith('review.unit.ud.n5.') || lesson.review));

  const prefix = JSON.parse(await readFile('src/course/teaching-index.generated.json', 'utf8'));
  const teachingLessonIndices = new Set(prefix.plans.map(([lessonIndex]) => lessonIndex));
  const nominalLessonIndices = batch.lessons.map(lesson => catalog.lessons.findIndex(candidate => candidate.id === lesson.id));
  assert.ok(nominalLessonIndices.every(index => index >= 90 && teachingLessonIndices.has(index)), 'Las lecciones N5 se añaden después del prefijo persistido y conservan su plan indexado.');
  const expectedPrefix96 = [...catalog.lessons.slice(0, 90).map(lesson => lesson.id), ...batch.lessons.map(lesson => lesson.id), ...batch.units.map(unit => `review.unit.${unit.id}`)];
  assert.deepEqual(catalog.lessons.slice(0, 96).map(lesson => lesson.id), expectedPrefix96, 'Las 96 posiciones históricas quedan reconstruidas antes de F.07.');
  assert.ok(batch.lessons.every(lesson => !catalog.lessons.slice(0, 90).some(candidate => candidate.id === lesson.id)), 'Las lecciones N5 no alteran el prefijo persistido.');

  const n5PrerequisiteIds = [...new Set(batch.objectives.flatMap(objective => objective.prerequisites.map(edge => edge.objectiveId)).filter(id => id.startsWith('obj.kana.')))];
  assert.ok(n5PrerequisiteIds.length > 0);
  const kanaItems = n5PrerequisiteIds.map((id: string) => catalog.itemFor(id.replace(/^obj\./u,'').replace(/\.kana-decoding$/u,'')));
  assert.ok(kanaItems.every(item => item.id.startsWith('kana.') && !item.id.includes('katakana')));
  const attempts = n5PrerequisiteIds.map((objectiveId, index) => {
    const foundLesson = catalog.lessons.find(lesson => lesson.tasks.some(task => task.objectiveId === objectiveId && task.mode === 'independent'));
    const found = foundLesson && { lesson:foundLesson, task:foundLesson.tasks.find(task => task.objectiveId === objectiveId && task.mode === 'independent') };
    assert.ok(found?.task.mode === 'independent', `Hay recuperación independiente para ${objectiveId}`);
    return { id:`n5-kana-${index}`,at:'2026-10-17T12:00:00.000Z',lessonId:found.lesson.id,taskId:found.task.id,itemId:found.task.itemId,kind:found.task.kind,mode:found.task.mode,answer:sessionApi.expectedAnswer(catalog.itemFor(found.task.itemId),found.task.kind,found.task),outcome:'correct',assisted:false,correction:false,round:0 };
  });
  const enoughKana = { ...sessionApi.freshSession(), phase:'complete', attempts };
  assert.equal(enoughKana.completed.length, 0, 'La fixture no completa lecciones antiguas para forzar el resultado.');
  const nominalIndex = catalog.learningPathLessonIds.indexOf('batch.n5.nominal.lexicon');
  assert.ok(nominalIndex > 0, 'El acceso temprano no fuerza N5 antes de sus proveedores.');
  for (const objectiveId of n5PrerequisiteIds) {
    const providers = catalog.lessons.filter(lesson => lesson.tasks.some(task => task.objectiveId === objectiveId && task.mode === 'independent'));
    assert.ok(providers.some(provider => catalog.learningPathLessonIds.indexOf(provider.id) < nominalIndex), `Proveedor de ${objectiveId} antecede N5 en la ruta estática.`);
  }
  assert.equal(eligibility.eligibilityForLesson('batch.n5.nominal.lexicon', enoughKana, { access:'preview' }).eligible, true, 'La lección léxica N5 puede abrirse con recuperación independiente de sus requisitos, aunque otra lección tenga precedencia en next.');
  const nominalNext = eligibility.nextLearningStep(enoughKana, { access:'preview' });
  assert.equal(nominalNext.lessonId, 'batch.n5.nominal.title', 'Una aplicación nominal disponible gana frente a contenidos fundacionales elegibles.');
  assert.equal(nominalNext.kind, 'learn');
  assert.deepEqual(enoughKana.completed, [], 'Elegir una aplicación no agrega lecciones completadas.');
  assert.equal(eligibility.eligibilityForLesson('batch.n5.nominal.identity', enoughKana, { access:'preview' }).eligible, false, 'Las fórmulas esperan recuperación independiente de sus roles, presentados en la lección léxica anterior.');
  assert.equal(n5PrerequisiteIds.length, 17, 'El positivo cubre los 17 requisitos kana.');
  for (const [index, objectiveId] of n5PrerequisiteIds.entries()) {
    const dependentObjectiveIds = new Set(batch.objectives.filter(objective => objective.prerequisites.some(edge => edge.objectiveId === objectiveId)).map(objective => objective.id));
    const dependentTask = catalog.lessons.flatMap(lesson => lesson.tasks).find(task => dependentObjectiveIds.has(task.objectiveId));
    assert.ok(dependentTask, `Existe una tarea cuyo objetivo declara ${objectiveId}.`);
    const missingKana = { ...enoughKana, attempts:attempts.filter((_, attemptIndex) => attemptIndex !== index) };
    assert.equal(eligibility.eligibilityForTask(dependentTask, missingKana, { access:'preview' }).eligible, false, `La ausencia de ${objectiveId} bloquea directamente la tarea dependiente.`);
    const assistedKana = { ...enoughKana, attempts:attempts.map((attempt, attemptIndex) => attemptIndex === index ? { ...attempt, assisted:true } : attempt) };
    assert.equal(eligibility.eligibilityForTask(dependentTask, assistedKana, { access:'preview' }).eligible, false, `La respuesta asistida de ${objectiveId} no satisface el requisito de la tarea dependiente.`);
  }
  const roleAttempts = ['word.n5.gakusei','word.n5.kaishain'].map((itemId,index) => {
    const objectiveId = itemId;
    const id = `obj.${objectiveId}.lexical-meaning-retrieval`;
    const foundLesson = catalog.lessons.find(lesson => lesson.tasks.some(task => task.objectiveId === id && task.mode === 'independent'));
    const task = foundLesson?.tasks.find(candidate => candidate.objectiveId === id && candidate.mode === 'independent');
    assert.ok(task, `Lección léxica recuperable para ${id}`);
    return { id:`role-${index}`,at:'2026-10-17T12:01:00.000Z',lessonId:foundLesson.id,taskId:task.id,itemId:task.itemId,kind:task.kind,mode:task.mode,answer:sessionApi.expectedAnswer(catalog.itemFor(task.itemId),task.kind,task),outcome:'correct',assisted:false,correction:false,round:0 };
  });
  const roleReady = { ...enoughKana, attempts:[...attempts,...roleAttempts] };
  assert.equal(eligibility.eligibilityForLesson('batch.n5.nominal.identity', roleReady, { access:'preview' }).eligible, true, 'Tras recuperar los dos roles y la palabra canónica わたし, se abre la aplicación nominal.');
  assert.equal(eligibility.eligibilityForLesson('batch.n5.nominal.polarity', roleReady, { access:'preview' }).eligible, true, 'El contraste puede usarse al recuperar esos mismos dos roles.');
  const practicalCandidates = catalog.learningPathLessonIds.filter(id => eligibility.eligibilityForLesson(id, roleReady, { access:'preview' }).eligible
    && catalog.didacticUnits.some(unit => unit.lessons.includes(id) && unit.coverTone === 'application'));
  assert.ok(practicalCandidates.length > 1, 'La fixture dispone de varias aplicaciones para comprobar el desempate.');
  assert.equal(eligibility.nextLearningStep(roleReady, { access:'preview' }).lessonId, practicalCandidates[0], 'Entre aplicaciones elegibles conserva el orden pedagógico configurado.');

  let active = sessionApi.openLesson(enoughKana, 'demo.k-row');
  active = { ...active, started:true, phase:'practice' };
  assert.equal(eligibility.nextLearningStep(active, { access:'preview' }).kind, 'resume');
  assert.equal(eligibility.nextLearningStep(active, { access:'preview' }).lessonId, 'demo.k-row');

  const polarity = catalog.lessons.find(lesson => lesson.id === 'batch.n5.nominal.polarity');
  const negative = polarity.tasks.find(task => task.itemId === 'pattern.n5.negative-gakusei');
  const alternative = catalog.itemFor(negative.itemId).forms[0];
  let answer = sessionApi.openLesson(sessionApi.freshSession(), polarity.id, { taskIndex:polarity.tasks.indexOf(negative) });
  answer = sessionApi.beginLessonPractice(answer);
  answer = { ...answer, answer:alternative };
  answer = sessionApi.recordAnswer(answer);
  assert.equal(answer.attempts.at(-1).outcome, 'correct', 'La variante formal declarada se acepta por contrato Item.forms común.');
  const { feedbackForAttempt } = await server.ssrLoadModule('/prototipo-ui/beginner-input.ts');
  assert.match(feedbackForAttempt(answer.attempts.at(-1)).explanation, /Variante escrita aceptada/u, 'El feedback explica una variante aceptada distinta de la respuesta de referencia.');
  const review = catalog.lessons.find(lesson => lesson.id === 'review.unit.ud.n5.nominal.polarity');
  assert.ok(review.tasks.find(task => task.objectiveId === negative.objectiveId).prompt, 'El repaso conserva la consigna contextual del lote.');

  const routeResult = route.courseRoute(sessionApi.freshSession(), { access:'preview' });
  assert.ok(routeResult.units.some(entry => entry.unit.id === 'ud.n5.nominal.identity'));
  assert.ok(routeResult.units.filter(entry => entry.unit.id.startsWith('ud.n5.')).every(entry => entry.editorialStatus === 'draft'));
  process.stdout.write(`${JSON.stringify({ valid:true, counts:{items:batch.items.length,objectives:batch.objectives.length,tasks:batch.lessons.flatMap(lesson=>lesson.tasks).length,lessons:batch.lessons.length,units:batch.units.length,parts:batch.units.flatMap(unit=>unit.parts).length,teachingPlans:batch.teachingPlans.length}, n5KanaPrerequisites:n5PrerequisiteIds.length, legacyLessonPrefix:90, scope:'partial; publication blocked; 2/2 unit covers and 4/4 lesson covers assigned in preview; no audio/speaking/handwriting claims' },null,2)}\n`);
} finally { await server.close(); }
