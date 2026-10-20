import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const batch = JSON.parse(await readFile(new URL('../src/course/n5-verb-bridge-batch.json', import.meta.url), 'utf8'));
const runtime = await readFile(new URL('../src/course/catalog.ts', import.meta.url), 'utf8');
const session = await readFile(new URL('../src/course/session.ts', import.meta.url), 'utf8');
const ids = (rows, label) => {
  const values = rows.map(({ id }) => id);
  assert.equal(new Set(values).size, values.length, `${label}: IDs duplicados`);
  return new Set(values);
};
const normaliseMeaning = value => value.normalize('NFKC').trim().toLocaleLowerCase('es').replace(/\s+/gu, ' ');
const romajiByKana = new Map(Object.entries({ あ:'a',い:'i',う:'u',え:'e',お:'o',か:'ka',き:'ki',く:'ku',け:'ke',こ:'ko',さ:'sa',し:'shi',す:'su',せ:'se',そ:'so',た:'ta',ち:'chi',つ:'tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'fu',へ:'he',べ:'be',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'o',ん:'n',が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'ji',ず:'zu',ぜ:'ze',ぞ:'zo',だ:'da',ぢ:'ji',づ:'zu',で:'de',ど:'do' }));
const transliterateKana = value => [...value].map(kana => romajiByKana.get(kana) ?? kana).join('');

assert.equal(batch.schema, 1);
assert.equal(batch.status, 'draft');
assert.deepEqual(batch.editorialIds, ['N5.07.1', 'N5.07.2', 'N5.07.3', 'N5.07.4']);
assert.equal(batch.inventory.length, 4);
const sourceIds = ids(batch.sourceRefs, 'fuentes');
const inventoryIds = ids(batch.inventory, 'inventario');
const itemIds = ids(batch.items, 'ítems');
const objectiveIds = ids(batch.objectives, 'objetivos');
const lessonIds = ids(batch.lessons, 'lecciones');

// Mirror the runtime Task contract intentionally: production uses `writing`;
// short-answer requires declared answers and only structure dimensions support it.
assert.match(runtime, /kind: 'reading' \| 'writing' \| 'meaning' \| 'short-answer'/);
assert.match(runtime, /kind === 'writing'[\s\S]*written-form-production[\s\S]*written-production/);
assert.match(runtime, /kind === 'meaning'[\s\S]*lexical-meaning-retrieval[\s\S]*free-text/);
assert.match(session, /kind==='meaning'\?matchesMeaning\(item,s\.answer\)/);
assert.match(session, /\[item\.meaning,\.\.\.\(item\.meanings\?\?\[\]\)\]/);
assert.match(session, /answer\.normalize\('NFKC'\)\.trim\(\)\.toLocaleLowerCase\('es'\)\.replace\(\/\\s\+\/gu,' '\)/);

for (const source of batch.sourceRefs) {
  assert.match(source.url, /^https:\/\//);
  assert.ok(source.accessedAt && source.license && source.claims.length, `fuente incompleta: ${source.id}`);
}
for (const verb of batch.inventory) {
  assert.ok(sourceIds.has(verb.sourceRef));
  assert.equal(verb.review.status, 'draft');
  for (const form of [verb.dictionary, ...Object.values(verb.forms)]) assert.match(form, /^[ぁ-ゖー]+$/);
}
for (const item of batch.items) {
  assert.ok(batch.sourceRefs.some(source => source.url === item.source), `${item.id}: fuente no registrada`);
  assert.equal(typeof item.form, 'string');
  assert.ok(item.form.length > 0, `${item.id}: falta form`);
  assert.equal(item.reading, transliterateKana(item.form), `${item.id}: reading debe ser romaji revisable de form`);
  assert.ok(!/[ぁ-ゖァ-ヺ]/u.test(item.reading), `${item.id}: reading debe estar en romaji`);
  assert.ok(item.review && ['draft', 'approved'].includes(item.review.status), `${item.id}: falta review del contrato Item`);
}
for (const objective of batch.objectives) {
  assert.ok(itemIds.has(objective.itemId), `${objective.id}: item inexistente`);
  assert.ok(batch.units.some(unit => unit.id === objective.unitId));
  assert.equal(objective.status, 'draft');
}

let taskCount = 0;
for (const lesson of batch.lessons) {
  assert.ok(batch.units.some(unit => unit.lessons.includes(lesson.id)), `${lesson.id}: falta unidad inversa`);
  assert.equal(lesson.status, 'draft');
  assert.equal(lesson.coverStatus, 'pending-selection');
  assert.ok(lesson.tasks.length);
  for (const task of lesson.tasks) {
    taskCount++;
    assert.equal(task.mode, 'independent');
    assert.ok(!Object.hasOwn(task, 'context'), `${task.id}: elimina context de tarea vacío/duplicado`);
    assert.ok(inventoryIds.has(task.inventoryId), `${task.id}: inventoryId inválido`);
    assert.ok(itemIds.has(task.itemId));
    assert.ok(objectiveIds.has(task.objectiveId));
    assert.equal(batch.objectives.find(row => row.id === task.objectiveId).itemId, task.itemId);
    assert.ok(lesson.items.includes(task.itemId));
    assert.equal(task.responseSpec.input, 'keyboard');
    assert.ok(Array.isArray(task.acceptedAnswers) && task.acceptedAnswers.length);
    const item = batch.items.find(row => row.id === task.itemId);
    const verb = batch.inventory.find(row => row.id === task.inventoryId);
    if (task.kind === 'writing') {
      assert.notEqual(task.prompt, item.context, `${task.id}: prompt e Item.context no deben duplicar la consigna`);
      assert.ok(item.context && !/\bEscribe\b/u.test(item.context), `${task.id}: Item.context aporta verbo/situación; prompt aporta la instrucción`);
      assert.equal(task.responseSpec.language, 'ja');
      assert.equal(task.responseSpec.system, 'hiragana');
      assert.equal(batch.objectives.find(row => row.id === task.objectiveId).dimension, 'written-form-production');
      assert.deepEqual(task.acceptedAnswers, [task.answer, ...(task.acceptedVariants ?? [])]);
      assert.ok(task.acceptedAnswers.every(answer => [item.form, ...(item.forms ?? [])].includes(answer)));
      assert.ok(task.acceptedAnswers.every(answer => /^[ぁ-ゖー]+$/.test(answer)));
    } else {
      assert.equal(task.kind, 'meaning');
      assert.equal(task.responseSpec.language, 'es');
      assert.equal(task.responseSpec.system, 'free-text');
      assert.equal(batch.objectives.find(row => row.id === task.objectiveId).dimension, 'lexical-meaning-retrieval');
      assert.equal(item.meaning, verb.meaning, `${task.id}: evaluación runtime compara contra Item.meaning`);
      assert.deepEqual(task.acceptedAnswers, [verb.meaning]);
      // Meaning ignores task.acceptedAnswers: its actual source is Item.meaning/meanings.
      assert.ok([item.meaning, ...(item.meanings ?? [])].some(value => normaliseMeaning(value) === normaliseMeaning(task.answer)));
      assert.equal(task.answer, verb.meaning);
      // Meaning-leak guard, scoped to the 4 meaning tasks: a simplified Item.meaning
      // could legitimately collide with the verb/scene context of a writing task, so
      // those 16 tasks are excluded. Surface checked: Item.context only. Comparison
      // is a normalised substring (NFKC, trim, lowercase es, collapsed spaces); it
      // does not detect synonyms/paraphrases and does not inspect prompt, forms or
      // teaching text.
      const visibleContext = normaliseMeaning(item.context ?? '');
      for (const answerMeaning of [item.meaning, ...(item.meanings ?? [])].filter(Boolean)) {
        assert.ok(!visibleContext.includes(normaliseMeaning(answerMeaning)), `${item.id}: Item.context no debe revelar Item.meaning/meanings`);
      }
    }
  }
}
assert.equal(taskCount, 20);
for (const plan of batch.teachingPlans) {
  assert.ok(lessonIds.has(plan.lessonId));
  assert.ok(plan.steps.some(step => step.kind === 'explanation'));
  assert.ok(plan.steps.some(step => step.kind === 'guided-practice'));
  for (const sourceId of plan.sourceRefs) assert.ok(sourceIds.has(sourceId));
  for (const step of plan.steps) {
    for (const id of step.itemIds) assert.ok(itemIds.has(id));
    for (const id of step.introducedObjectiveIds) assert.ok(objectiveIds.has(id));
  }
}
assert.deepEqual(new Set(batch.learningPathLessonIds), lessonIds);
assert.equal(batch.learningPathLessonIds.length, lessonIds.size);
for (const requirement of batch.kanaRequirements) {
  assert.ok(lessonIds.has(requirement.lessonId));
  assert.match(requirement.dependencyStatus, /pendiente/);
  const lesson = batch.lessons.find(row => row.id === requirement.lessonId);
  const visible = [lesson.description, lesson.intro, lesson.note,
    ...lesson.tasks.flatMap(task => [task.prompt, task.answer, ...(task.acceptedAnswers ?? [])]),
    ...batch.items.filter(item => lesson.items.includes(item.id)).flatMap(item => [item.form, ...(item.forms ?? []), item.context]),
    ...batch.teachingPlans.find(plan => plan.lessonId === lesson.id).steps.flatMap(step => step.paragraphs)]
    .filter(Boolean).join('');
  const required = [...new Set(visible.match(/[ぁ-ゖー]/gu) ?? [])].sort();
  assert.deepEqual([...requirement.kana].sort(), required, `${lesson.id}: kana visible/requerido debe coincidir`);
}
assert.equal(batch.kanaRequirements.length, batch.lessons.length);
for (const part of batch.units.flatMap(unit => unit.parts)) {
  assert.ok(batch.editorialIds.includes(part.editorialId));
  assert.ok(part.lessonIds.every(id => lessonIds.has(id)));
}
assert.ok(!batch.scope.included.some(text => /reconocimiento del vínculo léxico|reconocimiento diccionario.*～ます/i.test(text)));
assert.ok(batch.scope.included.some(text => /no reconocimiento ni conversión/i.test(text)));
console.log(`N5 puente verbal draft: ${batch.inventory.length} verbos, ${batch.lessons.length} lecciones, ${batch.objectives.length} objetivos, ${taskCount} tareas; compatibles con Task/validateTaskContract y evaluación runtime de meaning.`);
