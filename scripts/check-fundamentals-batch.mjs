import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const session = await server.ssrLoadModule('/src/course/session.ts');
  const eligibility = await server.ssrLoadModule('/src/course/eligibility.ts');
  const batch = await server.ssrLoadModule('/src/course/fundamentals-batch.ts');
  const yoon = await server.ssrLoadModule('/src/course/yoon-batch.ts');
  const n5Communication = await server.ssrLoadModule('/src/course/n5-communication-batch.ts');
  const report = batch.validateFundamentalsBatch();
  assert.equal(report.valid, true, JSON.stringify(report));
  assert.equal(report.counts.rows, 8);
  assert.equal(report.counts.kana, 36);
  assert.deepEqual(batch.batchRowDefinitions.slice(0, 8).map(row => row.key), ['s','t','n','h','m','y','r','w'], 'Las ocho filas previas conservan su prefijo y orden.');

  const n5Refs = ['N5.01.1','N5.01.2','N5.01.3','N5.01.4','N5.01.5','N5.02.1','N5.02.2','N5.02.3','N5.02.4','N5.02.5'];
  const n5GateLessons = n5Communication.n5CommunicationSource.lessons.filter(lesson => n5Refs.includes(lesson.reference));
  assert.deepEqual(n5GateLessons.map(lesson => lesson.reference), n5Refs, 'El catálogo mantiene las diez lecciones N5 de comunicación bajo sus referencias estables.');
  const emptyProfile = session.freshSession();
  assert.equal(emptyProfile.version, 1, 'La ampliación conserva el contrato de sesión v1.');
  const n5Gate = n5GateLessons.map(record => ({
    reference: record.reference,
    lessonId: record.id,
    eligibility: eligibility.eligibilityForLesson(record.id, emptyProfile, { access: 'preview' }),
  }));
  assert.ok(n5Gate.every(entry => !entry.eligibility.eligible && entry.eligibility.missingPrerequisites.length > 0),
    'La guardia estructural conserva bloqueadas las diez lecciones N5 en perfil vacío; no simula su recorrido.');
  const goObjective = catalog.objectives.find(objective => objective.id === 'obj.kana.go.kana-decoding');
  assert.ok(goObjective?.prerequisites.some(edge => edge.objectiveId === 'obj.kana.ko.kana-decoding' && edge.relation === 'independent-recall'),
    'El objetivo de ご conserva su requisito independiente de こ.');
  const nihongoObjective = catalog.objectives.find(objective => objective.id === 'obj.word.n5.nihongo.lexical-meaning-retrieval');
  assert.ok(nihongoObjective?.prerequisites.some(edge => edge.objectiveId === goObjective.id && edge.relation === 'independent-recall'),
    'La ruta de にほんご hereda el requisito independiente de ご; completar K por sí sola no cierra N5.02.5.');

  const legacyItems = ['kana.a','kana.i','kana.u','kana.e','kana.o','kana.ka','kana.ki','kana.ku','kana.ke','kana.ko','word.ie','word.ao','word.ai','word.kao','word.koe','word.ike'];
  const legacyLessons = ['demo.vowels','demo.vowel-words','demo.review-vowels','demo.k-row','demo.k-words','demo.review-mixed'];
  const legacyPath = [...legacyLessons];
  const legacyObjectiveIds = [
    ...['kana.a','kana.i','kana.u','kana.e','kana.o','kana.ka','kana.ki','kana.ku','kana.ke','kana.ko'].map(id => `obj.${id}.kana-decoding`),
    ...['word.ie','word.ao','word.ai','word.kao','word.koe','word.ike'].flatMap(id => [`obj.${id}.kana-decoding`,`obj.${id}.written-form-production`,`obj.${id}.lexical-meaning-retrieval`]),
  ];
  assert.deepEqual(catalog.items.slice(0, legacyItems.length).map(item => item.id), legacyItems, 'Los índices de ítems anteriores permanecen intactos.');
  assert.deepEqual(catalog.lessons.slice(0, legacyLessons.length).map(lesson => lesson.id), legacyLessons, 'Las seis lecciones legacy conservan posición e ID.');
  assert.deepEqual(catalog.learningPathLessonIds.filter(id => legacyPath.includes(id)), legacyPath, 'Las lecciones legacy conservan su orden relativo de recomendación.');
  assert.deepEqual(catalog.objectives.slice(0, legacyObjectiveIds.length).map(objective => objective.id), legacyObjectiveIds, 'Los 28 objetivos legacy conservan posición e ID.');

  const yoonItemIds = new Set(yoon.yoonEditorialSource.items.map(item => item.id));
  const kanaItems = catalog.items.filter(item => item.id.startsWith('kana.') && !yoonItemIds.has(item.id));
  const katakana = kanaItems.filter(item => item.id.startsWith('kana.katakana.'));
  const modifiedHiragana = kanaItems.filter(item => /^kana\.(?:ga|gi|gu|ge|go|za|ji|zu|ze|zo|da|di|du|de|do|ba|bi|bu|be|bo|pa|pi|pu|pe|po)$/u.test(item.id));
  assert.equal(kanaItems.length, 117, 'El catálogo contiene 46 hiragana básicos, 25 modificados y 46 katakana.');
  assert.equal(katakana.length, 46);
  assert.equal(modifiedHiragana.length, 25);
  assert.equal(new Set(kanaItems.map(item => item.id)).size, kanaItems.length);
  assert.deepEqual(catalog.items.slice(legacyItems.length, legacyItems.length + batch.batchItems.length).map(item => item.id), batch.batchItems.map(item => item.id), 'El lote se anexa después de los ítems legacy.');
  assert.deepEqual(catalog.lessons.slice(legacyLessons.length, legacyLessons.length + batch.batchLessons.length).filter(lesson=>!lesson.review).map(lesson => lesson.id), batch.batchLessons.map(lesson => lesson.id), 'El lote se anexa después de las lecciones legacy.');
  assert.deepEqual(catalog.learningPathLessonIds.filter(id => batch.batchLearningPathLessonIds.includes(id)), batch.batchLearningPathLessonIds, 'El orden propio del lote se conserva dentro del recorrido.');

  for (const [itemId, alias] of [['kana.shi','si'],['kana.chi','ti'],['kana.tsu','tu'],['kana.fu','hu']]) {
    const item = catalog.itemFor(itemId);
    if (item.readings?.includes(alias)) assert.equal(session.matchesReading(item, alias), true, `${itemId} acepta solo el alias declarado ${alias}.`);
    else assert.equal(session.matchesReading(item, alias), false, `${itemId} no infiere el alias no declarado ${alias}.`);
  }
  assert.ok(!catalog.itemFor('kana.wo').readings?.includes('o'), 'La lectura contextual de partícula o no se convierte en alias de identificación de を.');

  const syntheticAttempt = (task, id) => ({
    id, at: '2026-10-15T12:00:00.000Z', lessonId: task.lessonId, taskId: task.id,
    itemId: task.itemId, kind: task.kind, mode: task.mode,
    answer: session.expectedAnswer(catalog.itemFor(task.itemId), task.kind), outcome: 'correct',
    assisted: false, correction: false, round: 0,
  });
  let progress = session.freshSession();
  const legacyKanaAttempts = catalog.lessons
    .filter(lesson => ['demo.vowels','demo.k-row'].includes(lesson.id))
    .flatMap(lesson => lesson.tasks.filter(task => task.itemId.startsWith('kana.') && task.mode === 'independent')
      .map(task => syntheticAttempt({ ...task, lessonId: lesson.id }, `fixture-${lesson.id}-${task.itemId}`)));
  progress = { ...progress, attempts: legacyKanaAttempts };
  const rowKeys = ['s','t','n','h','m','y','r','w'];
  for (const key of rowKeys) {
    const rowId = `batch.hiragana.${key}-row`;
    const appId = `batch.hiragana.${key}-application`;
    const rowLesson = catalog.lessons.find(lesson => lesson.id === rowId);
    const appLesson = catalog.lessons.find(lesson => lesson.id === appId);
    assert.ok(rowLesson && appLesson, `Falta el par fila/aplicación ${key}.`);
    assert.ok(rowLesson.tasks.every(task => task.itemId.startsWith('kana.')), `${rowId} solo pregunta kana nuevos.`);
    assert.ok(appLesson.tasks.every(task => !task.itemId.startsWith('kana.')), `${appId} conserva los objetivos de aplicación separados.`);
    assert.equal(eligibility.eligibilityForLesson(rowId, progress, { access: 'preview' }).eligible, true, `${rowId} puede aprenderse con las vocales y bases necesarias.`);
    assert.equal(eligibility.eligibilityForLesson(appId, progress, { access: 'preview' }).eligible, false, `${appId} espera antes de recuperar sus propios componentes.`);
    const rowAttempts = rowLesson.tasks.filter(task => task.mode === 'independent')
      .map(task => syntheticAttempt({ ...task, lessonId: rowId }, `fixture-${rowId}-${task.itemId}`));
    progress = { ...progress, attempts: [...progress.attempts, ...rowAttempts] };
    const application = eligibility.eligibilityForLesson(appId, progress, { access: 'preview' });
    assert.equal(application.eligible, true, `${appId} queda alcanzable tras recuperación independiente de sus componentes: ${JSON.stringify(application.missingPrerequisites)}`);
  }

  const koLessonIdReal = 'curriculum.hiragana.ko-recovery';
  const koLesson = catalog.lessons.find(lesson => lesson.id === koLessonIdReal);
  assert.ok(koLesson, 'La recuperación curricular focal de こ existe.');
  assert.equal(catalog.lessons.filter(lesson => lesson.id === koLessonIdReal).length, 1);
  assert.deepEqual(koLesson.items.map(item => item.id), ['kana.ko']);
  assert.deepEqual(koLesson.introducedObjectiveIds, ['obj.kana.ko.kana-decoding']);
  assert.deepEqual(koLesson.tasks.map(task => task.mode), ['guided','independent']);
  assert.deepEqual(koLesson.tasks.map(task => task.id), ['guided.reading.kana.ko.f032-ko','independent.reading.kana.ko.f032-ko']);
  assert.equal(catalog.objectives.filter(objective => objective.id === 'obj.kana.ko.kana-decoding').length, 1, 'Reutiliza el objetivo de こ sin duplicar el nodo del grafo.');
  const koUnit = catalog.didacticUnits.find(unit => unit.id === 'ud.fund.hiragana.k-ko-recovery');
  assert.deepEqual(koUnit.lessons, [koLessonIdReal]);
  assert.deepEqual(koUnit.objectiveIds, []);
  assert.deepEqual(koUnit.supportObjectiveIds, ['obj.kana.ko.kana-decoding']);
  assert.deepEqual(koUnit.parts.flatMap(part => part.lessonIds), [koLessonIdReal]);
  assert.equal(koUnit.cover.status, 'pending-selection');
  const koProgress = { ...progress, attempts: progress.attempts.filter(attempt => !(attempt.lessonId === 'demo.k-row' && attempt.itemId === 'kana.ko')) };
  assert.equal(eligibility.eligibilityForLesson(koLessonIdReal, koProgress, { access: 'preview' }).eligible, true,
    'La recuperación focal de こ es elegible con los prerrequisitos alcanzables.');
  const goLesson = catalog.lessons.find(lesson => lesson.id === 'batch.hiragana.g-row');
  assert.ok(goLesson, 'Fila G existe en el catálogo.');
  assert.equal(eligibility.eligibilityForLesson(goLesson.id, koProgress, { access: 'preview' }).eligible, false,
    'Fila G espera la recuperación independiente de こ.');
  const koTask = koLesson.tasks.find(task => task.mode === 'independent');
  const koAttempt = syntheticAttempt({ ...koTask, lessonId: koLessonIdReal }, `fixture-${koLessonIdReal}-independent-ko`);
  const withIndependentKo = { ...koProgress, attempts: [...koProgress.attempts, koAttempt] };
  assert.equal(eligibility.eligibilityForLesson(goLesson.id, withIndependentKo, { access: 'preview' }).eligible, true,
    'La recuperación independiente de こ habilita Fila G en el fixture de contrato.');

    const kLessonIdReal = 'curriculum.hiragana.k-recovery';
  const kLesson = catalog.lessons.find(lesson => lesson.id === kLessonIdReal);
  assert.ok(kLesson, 'La recuperación curricular focal de か・き・く・け existe.');
  assert.equal(catalog.lessons.filter(lesson => lesson.id === kLessonIdReal).length, 1);
  assert.deepEqual(kLesson.items.map(item => item.id), ['kana.ka', 'kana.ki', 'kana.ku', 'kana.ke']);
  assert.deepEqual(kLesson.introducedObjectiveIds, ['obj.kana.ka.kana-decoding', 'obj.kana.ki.kana-decoding', 'obj.kana.ku.kana-decoding', 'obj.kana.ke.kana-decoding']);
  assert.deepEqual(kLesson.tasks.map(task => task.mode), ['guided','independent','guided','independent','guided','independent','guided','independent']);
  assert.deepEqual(kLesson.tasks.map(task => task.objectiveId), kLesson.tasks.map(task => `obj.${task.itemId}.kana-decoding`), 'Cada tarea consulta el objetivo estable de su propio kana.');
  assert.ok(kLesson.tasks.every(task => task.acceptedAnswers === undefined), 'Las respuestas se obtienen del catálogo y el contrato compartido; no se fijan en tareas/UI.');
  assert.equal(catalog.objectives.filter(objective => objective.id === 'obj.kana.ka.kana-decoding').length, 1, 'Reutiliza el objetivo de か sin duplicar el nodo del grafo.');
  const kUnit = catalog.didacticUnits.find(unit => unit.id === 'ud.fund.hiragana.k-recovery');
  assert.deepEqual(kUnit.lessons, [kLessonIdReal]);
  assert.deepEqual(kUnit.objectiveIds, []);
  assert.deepEqual(kUnit.supportObjectiveIds, ['obj.kana.ka.kana-decoding', 'obj.kana.ki.kana-decoding', 'obj.kana.ku.kana-decoding', 'obj.kana.ke.kana-decoding']);
  assert.deepEqual(kUnit.parts.flatMap(part => part.lessonIds), [kLessonIdReal]);
  assert.equal(kUnit.cover.status, 'selected-preview');
  assert.equal(kUnit.cover.mediaId, 'cover.reference.thematic.ud.fund.hiragana.k-recovery');
  assert.equal(eligibility.eligibilityForLesson(kLessonIdReal, progress, { access: 'preview' }).eligible, true,
    'La recuperación focal de か・き・く・け es elegible con los prerrequisitos alcanzables.');

  const pureProgress = { ...progress, attempts: progress.attempts.filter(attempt => attempt.lessonId !== 'demo.k-row') };
  assert.equal(eligibility.eligibilityForLesson(goLesson.id, pureProgress, { access: 'preview' }).eligible, false,
    'Fila G espera las bases K sin recurrir a demo.k-row.');
  const kIndependentTasks = kLesson.tasks.filter(task => task.mode === 'independent');
  const kAttempts = kIndependentTasks.map(task => syntheticAttempt({ ...task, lessonId: kLessonIdReal }, `fixture-${kLessonIdReal}-${task.itemId}`));
  const withCurricularK = { ...pureProgress, attempts: [...pureProgress.attempts, koAttempt, ...kAttempts] };
  assert.equal(eligibility.eligibilityForLesson(goLesson.id, withCurricularK, { access: 'preview' }).eligible, true,
    'La recuperación independiente de か・き・く・け y こ habilita Fila G sin usar demo.k-row.');
  assert.equal(catalog.catalogVersion, 'shirube-course-demo-v2', 'La versión legacy no cambia por añadir el lote.');
  const recoveryMap = {
    k: kLesson.items.map(item => ({ itemId: item.id, objectiveId: `obj.${item.id}.kana-decoding`, tasks: kLesson.tasks.filter(task => task.itemId === item.id).map(task => task.id) })),
    ko: { itemId: koLesson.items[0].id, objectiveId: koLesson.introducedObjectiveIds[0], tasks: koLesson.tasks.map(task => task.id) },
    filaGPrerequisites: goLesson.introducedObjectiveIds.map(objectiveId => ({ objectiveId, requires: catalog.objectives.find(objective => objective.id === objectiveId).prerequisites.map(edge => edge.objectiveId) })),
    goPrerequisite: goObjective.prerequisites.find(edge => edge.objectiveId === 'obj.kana.ko.kana-decoding'),
    n5MeaningPrerequisite: nihongoObjective.prerequisites.find(edge => edge.objectiveId === goObjective.id),
    n5Gates: n5Gate.map(({ reference, lessonId, eligibility: result }) => ({ reference, lessonId, blocked: !result.eligible, missingPrerequisiteCount: result.missingPrerequisites.length })),
  };
  process.stdout.write(`${JSON.stringify({ ...report.counts, globalKana: kanaItems.length, legacyIdsAndIndexes: 'preserved', sessionVersion: emptyProfile.version, originalRowsPrefix: 's/t/n/h/m/y/r/w', added: { unit: 'ud.fund.hiragana.k-recovery', lesson: kLessonIdReal, units: 1, lessons: 1, tasks: kLesson.tasks.length, reusedObjectiveIds: kLesson.introducedObjectiveIds, newObjectiveNodes: 0, newItems: 0, cover: 'selected-preview' }, recoveryMap, independentKUnlocksGRowWithoutDemo: 'ok', koLessonEligibility: 'ok', independentKoUnlocksGRow: 'ok', aliases: 'declarative-only', rowToApplicationReachability: 'ok', review: 'draft' }, null, 2)}\n`);
} finally {
  await server.close();
}
