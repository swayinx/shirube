import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true, hmr: false } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const batch = await server.ssrLoadModule('/src/course/f07-batch.ts');
  const session = await server.ssrLoadModule('/src/course/session.ts');
  const responseContract = await server.ssrLoadModule('/src/course/response-contract.ts');
  const f07Teaching = await server.ssrLoadModule('/src/course/f07-teaching.ts');
  const source = batch.f07EditorialSource;
  const n5 = await server.ssrLoadModule('/src/course/n5-nominal-batch.ts');
  const authored = JSON.parse(await readFile('src/course/f07-batch.json', 'utf8'));
  assert.equal(source.status, 'draft');
  assert.equal(source.units.length, 7);
  assert.deepEqual(source.units.map(unit => unit.editorialIds[0]), ['F.07.1','F.07.2','F.07.3','F.07.4','F.07.5','F.07.6','F.07.7']);
  assert.ok(catalog.lessons.slice(0,96).every(lesson => !lesson.id.startsWith('batch.f07.')), 'Ninguna lección F.07 desplaza el prefijo persistido de 96.');
  assert.deepEqual(catalog.lessons.slice(90,96).map(lesson => lesson.id), [...n5.n5NominalSource.lessons.map(lesson => lesson.id), ...n5.n5NominalSource.units.map(unit => `review.unit.${unit.id}`)]);
  assert.deepEqual(catalog.lessons.slice(96,103).map(lesson => lesson.id), source.lessons.map(lesson => lesson.id), 'Las siete lecciones F.07 se anexan después del prefijo yōon/N5.');
  assert.ok(source.units.every(unit => unit.parts.length === 1 && unit.parts[0].status === 'partial' && unit.parts[0].sourceHref === 'temario-01-fundamentos.md#F-07'));
  assert.ok(source.units.every(unit => unit.requirements.find(row => row.modality === 'listening').status === 'proposed' && unit.requirements.find(row => row.modality === 'speaking').status === 'proposed'));
  assert.ok(source.units.every(unit => unit.requirements.find(row => row.modality === 'keyboard').status === 'not-applicable'));
  assert.ok(source.items.every(item => item.review.status === 'draft'));
  assert.ok(source.items.filter(item => item.id.startsWith('word.')).every(item => item.meaning && item.context && item.source.startsWith('https://')));
  assert.ok(authored.sourceRefs.every(ref => ref.accessedAt === '2026-10-17' && ref.claims.length));
  assert.ok(!source.lessons.some(lesson => lesson.items.some(id => ['word.f07.kite','pattern.f07.super','pattern.f07.kite-kite'].includes(id))));
  assert.ok(!source.lessons.some(lesson => lesson.intro.includes('きて') || lesson.intro.includes('スーパー')));
  const tasks = source.lessons.flatMap(lesson => lesson.tasks);
  assert.equal(tasks.length, 26);
  assert.equal(source.objectives.length, tasks.length);
  assert.equal(new Set(tasks.map(task => task.objectiveId)).size, tasks.length, 'Cada recuperación independiente tiene objetivo propio y repaso derivado.');
  assert.ok(tasks.every(task => task.kind === 'short-answer' && task.mode === 'independent' && task.acceptedAnswers.length));
  assert.ok(tasks.every(task => task.responseSpec.input === 'keyboard' && (task.responseSpec.system === 'free-text' && task.responseSpec.language === 'es' || ['hiragana','katakana'].includes(task.responseSpec.system) && task.responseSpec.language === 'ja')));
  assert.deepEqual(tasks.find(task => task.itemId === 'pattern.f07.long-e').acceptedAnswers, ['い・え','え・い']);
  assert.deepEqual(tasks.find(task => task.itemId === 'pattern.f07.long-o').acceptedAnswers, ['う・お','お・う']);
  assert.ok(tasks.filter(task => task.itemId === 'pattern.f07.long-e' || task.itemId === 'pattern.f07.long-o').every(task => task.responseSpec.language === 'ja' && task.responseSpec.system === 'hiragana'));
  assert.equal(responseContract.responseLanguageTag(tasks.find(task => task.itemId === 'word.shashin').responseSpec), 'ja');
  assert.equal(responseContract.responseLanguageTag(tasks.find(task => task.itemId === 'pattern.f07.sokuon-s').responseSpec), 'es');
  for (const task of tasks) assert.equal(catalog.validateTaskContract(task), undefined);
  for (const lesson of source.lessons) {
    const plan = f07Teaching.f07TeachingPlans.find(entry => entry.lessonId === lesson.id);
    assert.ok(plan && plan.sourceRefs.length > 0);
    assert.deepEqual(new Set(plan.steps.flatMap(step => step.introducedObjectiveIds)), new Set(lesson.introducedObjectiveIds));
  }
  const allForms = source.lessons.flatMap(lesson => lesson.items.map(id => catalog.itemFor(id).form));
  for (const form of ['がっこう','ざっし','きって','きっぷ','おばさん','おばあさん','こうこう','コーヒー','ほん','てんぷら','しんぶん']) assert.ok(allForms.some(value => value.includes(form)), `Falta ejemplo sourced ${form}`);
  assert.ok(source.lessons.some(lesson => lesson.tasks.some(task => task.acceptedAnswers.includes('しゃ・し・ん'))));
  const teachingExamples = f07Teaching.f07TeachingPlans.flatMap(plan => plan.steps.flatMap(step => step.examples ?? []));
  for (const [itemId, segments] of [['word.f07.kitte',['き','っ','て']],['word.f07.gakkou',['が','っ','こ','う']],['word.f07.kohi',['コ','ー','ヒ','ー']],['word.shashin',['しゃ','し','ん']],['kana.kya',['きゃ']]]) {
    assert.deepEqual(teachingExamples.find(example => example.itemId === itemId)?.segments, segments, `Segmentación visible de ${itemId}`);
  }
  for (const itemId of ['word.ai','word.shashin']) {
    const objective = source.objectives.find(entry => entry.itemId === itemId);
    const components = catalog.items.find(item => item.id === itemId)?.componentIds ?? [];
    assert.ok(components.length > 0, `${itemId} declara componentes kana para su segmentación.`);
    assert.deepEqual(objective.prerequisites.map(edge => edge.objectiveId), components.map(id => `obj.${id}.kana-decoding`), `${itemId} exige recuperar los kana que forman su lectura.`);
    assert.ok(objective.prerequisites.every(edge => edge.relation === 'independent-recall'));
  }
  assert.ok(source.objectives.find(entry => entry.itemId === 'kana.kya').prerequisites.some(edge => edge.objectiveId === 'obj.kana.kya.kana-decoding' && edge.relation === 'independent-recall'), 'Yōon conserva la lectura independiente de la unidad compuesta.');
  assert.ok(source.lessons.some(lesson => lesson.tasks.some(task => task.acceptedAnswers.includes('き・っ・ぷ'))));
  assert.ok(source.lessons.every(lesson => !lesson.coverMediaId));
  for (const index of [2, 3, 5, 6, 7]) {
    const unit = catalog.didacticUnits.find(entry => entry.id === `ud.fund.mora-f07-${index}`);
    assert.equal(unit.cover.status, 'selected-preview');
    assert.equal(unit.cover.mediaId, `cover.reference.thematic.ud.fund.mora-f07-${index}`);
  }
  for (const index of [1, 4]) {
    const unit = catalog.didacticUnits.find(entry => entry.id === `ud.fund.mora-f07-${index}`);
    assert.equal(unit.cover.status, 'pending-selection');
    assert.equal(unit.cover.mediaId, undefined);
  }
  const f07Task = tasks.find(task => task.acceptedAnswers.includes('しゃ・し・ん'));
  assert.equal(session.matchesDeclaredAnswer(f07Task, 'しゃ し ん'), true, 'La variante con espacios declarada se acepta.');
  assert.equal(session.matchesDeclaredAnswer(f07Task, 'しゃ・し・ん'), true, 'La variante con separador de mora se acepta.');
  assert.equal(session.matchesDeclaredAnswer(f07Task, 'しゃしん'), false, 'La respuesta sin segmentación no acredita segmentación.');
  const review = catalog.lessons.find(lesson => lesson.id === `review.unit.${source.units[6].id}`);
  const sourceTask = source.lessons[6].tasks.find(task => task.acceptedAnswers.includes('しゃ・し・ん'));
  const reviewTask = review.tasks.find(task => task.objectiveId === sourceTask.objectiveId);
  assert.deepEqual(reviewTask.acceptedAnswers, sourceTask.acceptedAnswers);
  assert.deepEqual(reviewTask.responseSpec, sourceTask.responseSpec);
  process.stdout.write(JSON.stringify({ parts: 7, items: source.items.length, objectives: source.objectives.length, independentTasks: tasks.length, examples: source.lessons.flatMap(lesson => lesson.items).length, covers: '5/7 unit previews and 5/7 lesson scenes assigned', reviewAnswers: 'preserved', separators: 'declared variants accepted' }, null, 2) + '\n');
} finally { await server.close(); }
