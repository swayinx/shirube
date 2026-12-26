import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const path = new URL('../src/course/n5-inflections-batch.json', import.meta.url);
const batch = JSON.parse(await readFile(path, 'utf8'));
const bridgeBatch = JSON.parse(await readFile(new URL('../src/course/n5-verb-bridge-batch.json', import.meta.url), 'utf8'));
const ids = (xs) => xs.map((x) => x.id);
const unique = (xs, label) => assert.equal(new Set(xs).size, xs.length, `${label}: IDs duplicados`);
const inventory = new Map<string, Record<string, any>>(batch.inventory.map((x) => [x.id, x]));
const lessons = new Map<string, Record<string, any>>(batch.lessons.map((x) => [x.id, x]));
const objectives = new Map<string, Record<string, any>>(batch.objectives.map((x) => [x.id, x]));
const tasks = new Map<string, Record<string, any>>(batch.tasks.map((x) => [x.id, x]));
const sources = new Map<string, Record<string, any>>(batch.sourceRefs.map((x) => [x.id, x]));
const godanI = { 'う': 'い', 'く': 'き', 'ぐ': 'ぎ', 'す': 'し', 'つ': 'ち', 'ぬ': 'に', 'ぶ': 'び', 'む': 'み', 'る': 'り' };
const godanA = { 'う': 'わ', 'く': 'か', 'ぐ': 'が', 'す': 'さ', 'つ': 'た', 'ぬ': 'な', 'ぶ': 'ば', 'む': 'ま', 'る': 'ら' };
function assertR5Contract(candidate) {
  assert.equal(candidate.objectives.length, 10, 'N5.08 debe conservar exactamente diez objetivos');
  const inv = new Map<string, Record<string, any>>(candidate.inventory.map((x) => [x.id, x]));
  const obj = new Map<string, Record<string, any>>(candidate.objectives.map((x) => [x.id, x]));
  for (const lesson of candidate.lessons) {
    assert.equal(lesson.objectives.length, 2, `${lesson.id}: debe separar un objetivo de significado y uno de producción`);
  }
  for (const objective of candidate.objectives) {
    const production = objective.modality === 'written-production';
    assert.equal(objective.skill, production ? 'written-form-production' : 'lexical-meaning-retrieval', `${objective.id}: skill no corresponde a la modalidad`);
  }
  for (const item of candidate.inventory) {
    if (item.meanings !== undefined) assert.equal(item.meaningReview, 'draft-source-supported', `${item.id}: meanings requiere un estado de revisión válido`);
    else assert.equal(item.meaningReview, undefined, `${item.id}: meaningReview sin variantes que revisar`);
  }
  for (const task of candidate.tasks) {
    const objective = obj.get(task.objectiveId);
    assert(objective, `${task.id}: objetivo ausente`);
    if (task.mode === 'keyboard-production') {
      assert.equal(task.response, 'exact-kana-form', `${task.id}: producción requiere respuesta exacta en kana`);
      assert.equal(objective.skill, 'written-form-production', `${task.id}: producción no acredita skill de forma escrita`);
    }
    for (const answer of task.answerMap) {
      const item = inv.get(answer.inventoryId);
      assert(item, `${task.id}: lexema inexistente en answerMap`);
      if (task.mode === 'recognition' && item.meanings !== undefined) {
        assert.equal(answer.acceptedMeaningsFrom, 'inventory.meanings', `${task.id}/${item.id}: variantes sin enlace a meanings revisables`);
      } else if (task.mode === 'recognition') {
        assert.notEqual(answer.acceptedMeaningsFrom, 'inventory.meanings', `${task.id}/${item.id}: enlace a meanings inexistente`);
      }
    }
  }
}
function expectedForms(item) {
  const word = item.dictionary;
  if (item.group === 'ichidan') return { masu: `${word.slice(0, -1)}ます`, nai: `${word.slice(0, -1)}ない`, ta: `${word.slice(0, -1)}た` };
  if (item.group === 'irregular-suru') return { masu: 'します', nai: 'しない', ta: 'した' };
  if (item.group === 'irregular-kuru') return { masu: 'きます', nai: 'こない', ta: 'きた' };
  const end = word.at(-1);
  assert(godanI[end] && godanA[end], `${item.id}: terminación godan no soportada`);
  const stem = word.slice(0, -1);
  const ta = item.group === 'godan-exception-ta' ? `${stem}った` : `${stem}${({ 'う': 'った', 'つ': 'った', 'る': 'った', 'む': 'んだ', 'ぶ': 'んだ', 'ぬ': 'んだ', 'く': 'いた', 'ぐ': 'いだ', 'す': 'した' })[end]}`;
  return { masu: `${stem}${godanI[end]}ます`, nai: `${stem}${godanA[end]}ない`, ta };
}

assert.equal(batch.status, 'draft');
assert.deepEqual(batch.editorialIds, ['N5.08.1','N5.08.2','N5.08.3','N5.08.4','N5.08.5']);
assert(!batch.editorialIds.includes('N5.08.6'));
assert.equal(batch.lessons.length, 5, 'el paquete debe conservar cinco lecciones draft');
assert.equal(batch.inventory.length, 11, 'el inventario del paquete debe conservar once lexemas');
assert.equal(batch.tasks.length, 10, 'el paquete debe conservar reconocimiento y producción en cinco lecciones');
assertR5Contract(batch);
for (const [label, xs] of [['inventario', batch.inventory], ['lessons', batch.lessons], ['objectives', batch.objectives], ['tasks', batch.tasks], ['teaching', batch.teaching], ['sources', batch.sourceRefs]]) unique(ids(xs), label);
for (const item of batch.inventory) {
  assert(sources.has(item.sourceRef), `${item.id}: sourceRef inexistente`);
  assert(/^[ぁ-ゖー]+$/.test(item.dictionary), `${item.id}: diccionario debe estar en kana`);
  for (const form of Object.values(item.forms) as string[]) assert(/^[ぁ-ゖー]+$/.test(form), `${item.id}: forma no kana ${form}`);
  assert(typeof item.meaning === 'string' && item.meaning.trim() === item.meaning && item.meaning.length > 0 && !item.meaning.includes(';'), `${item.id}: meaning debe ser una glosa primaria única`);
  if (item.meanings !== undefined) {
    assert(Array.isArray(item.meanings) && item.meanings.length > 0, `${item.id}: meanings no puede estar vacío`);
    assert.equal(new Set(item.meanings).size, item.meanings.length, `${item.id}: meanings contiene variantes duplicadas`);
    for (const meaning of item.meanings) assert(typeof meaning === 'string' && meaning.trim() === meaning && meaning.length > 0 && !meaning.includes(';') && meaning !== item.meaning, `${item.id}: variante vacía, ambigua o repetida en meaning`);
  }
  assert.deepEqual(item.forms, expectedForms(item), `${item.id}: conjugación no corresponde al diccionario/grupo`);
}
assert.equal(batch.inventory.reduce((count, item) => count + Object.keys(item.forms).length, 0), 33, 'el paquete debe conservar 33 formas declaradas');
const requiredKana = new Set(batch.inventory.flatMap((item) => [item.dictionary, ...Object.values(item.forms)]).join(''));
assert.deepEqual(new Set(batch.kanaRequirements.join('')), requiredKana, 'kanaRequirements debe coincidir exactamente con el inventario evaluado');
assert.equal(batch.kanaRequirements.join('').length, requiredKana.size, 'kanaRequirements no debe repetir kana');
for (const lesson of batch.lessons) {
  assert(batch.editorialIds.includes(lesson.editorialId), `${lesson.id}: editorialId fuera de alcance`);
  assert.equal(lesson.priorEditorialId, ({ 'N5.08.1':'N5.07.1', 'N5.08.2':'N5.07.1', 'N5.08.3':'N5.07.1', 'N5.08.4':'N5.07.2', 'N5.08.5':'N5.07.3' })[lesson.editorialId], `${lesson.id}: debe conservar el enlace de enseñanza previa declarado`);
  assert(['independent.affirmative.','independent.negative.','independent.past.'].includes(lesson.priorTaskPrefix), `${lesson.id}: prefijo de tarea previa no permitido`);
  assert(lessons.has(lesson.id), `${lesson.id}: lessonId no indexable`);
  assert(batch.teaching.some((t) => t.id === lesson.teachingId && t.lessonId === lesson.id), `${lesson.id}: enseñar antes de recuperar requerido`);
  for (const oid of lesson.objectives) assert(objectives.has(oid), `${lesson.id}: objetivo inexistente ${oid}`);
  for (const tid of lesson.taskIds) {
    assert(tasks.has(tid), `${lesson.id}: tarea inexistente ${tid}`);
    const taskRec = tasks.get(tid);
    const objective = taskRec ? objectives.get(taskRec.objectiveId) : undefined;
    assert(objective && objective.lessonId === lesson.id && lesson.objectives.includes(objective.id), `${lesson.id}: tarea ${tid} enlaza un objetivo ajeno a la lección`);
  }
  assert.deepEqual(lesson.objectives, batch.objectives.filter((objective) => objective.lessonId === lesson.id).map((objective) => objective.id), `${lesson.id}: objectives debe enumerar todos y solo los objetivos de su lección`);
  assert.deepEqual(lesson.taskIds, batch.tasks.filter((task) => objectives.get(task.objectiveId)?.lessonId === lesson.id).map((task) => task.id), `${lesson.id}: taskIds debe enumerar todas y solo las tareas de su lección`);
  assert(lesson.taskIds.some((id) => tasks.get(id)?.mode === 'recognition'), `${lesson.id}: falta reconocimiento`);
  assert(lesson.taskIds.some((id) => tasks.get(id)?.mode === 'keyboard-production'), `${lesson.id}: falta producción por teclado`);
  for (const modality of ['reading','keyboard','handwriting','listening','speaking']) assert(lesson.requirements[modality], `${lesson.id}: requisito ${modality} no declarado`);
}
for (const objective of batch.objectives) {
  assert(lessons.has(objective.lessonId), `${objective.id}: lección inexistente`);
  assert(['reading','written-production'].includes(objective.modality), `${objective.id}: modalidad no soportada`);
  assert(['lexical-meaning-retrieval','written-form-production'].includes(objective.dimension), `${objective.id}: dimensión no soportada`);
  assert.equal(objective.modality === 'reading' && objective.dimension === 'lexical-meaning-retrieval' || objective.modality === 'written-production' && objective.dimension === 'written-form-production', true, `${objective.id}: modalidad y dimensión no corresponden`);
  assert(['masu', 'nai', 'ta'].includes(objective.formKey), `${objective.id}: forma objetivo no declarada`);
  for (const iid of objective.inventoryIds) assert(inventory.has(iid), `${objective.id}: lexema inexistente ${iid}`);
}
for (const task of batch.tasks) {
  assert(objectives.has(task.objectiveId), `${task.id}: objetivo inexistente`);
  assert.equal(task.modelsHiddenDuringRecovery, true, `${task.id}: modelos deben ocultarse al recuperar`);
  const objective = objectives.get(task.objectiveId);
  assert(objective, `${task.id}: objetivo inexistente`);
  const lesson = lessons.get(objective.lessonId);
  assert(lesson, `${task.id}: lección inexistente`);
  assert(lesson.objectives.includes(objective.id), `${task.id}: objetivo no pertenece a la lección ${lesson.id}`);
  assert(lesson.taskIds.includes(task.id), `${task.id}: tarea no pertenece a la lección ${lesson.id}`);
  assert(['masu', 'nai', 'ta'].includes(task.formKey), `${task.id}: formKey no soportado`);
  assert.equal(task.formKey, objective.formKey, `${task.id}: forma no coincide con el objetivo`);
  assert.equal(task.kind, task.mode === 'recognition' ? 'meaning' : 'writing', `${task.id}: kind no corresponde a la respuesta recuperada`);
  assert.equal(task.mode === 'recognition' && objective.modality === 'reading' && objective.dimension === 'lexical-meaning-retrieval' || task.mode === 'keyboard-production' && objective.modality === 'written-production' && objective.dimension === 'written-form-production', true, `${task.id}: objetivo/modalidad no corresponde a la tarea`);
  assert(task.prompt.trim().length > 0 && task.response.trim().length > 0, `${task.id}: contrato de producción/respuesta vacío`);
  assert.deepEqual(task.answerMap.map((x) => x.inventoryId), objective.inventoryIds, `${task.id}: falta o sobra el mapeo lexema-respuesta`);
  for (const answer of task.answerMap) {
    assert.equal(answer.formKey, task.formKey, `${task.id}/${answer.inventoryId}: formKey inconsistente`);
    assert(inventory.has(answer.inventoryId), `${task.id}: answerMap refiere lexema inexistente`);
    assert.equal(answer.promptFrom, task.mode === 'recognition' ? 'inventory.forms' : 'inventory.dictionary', `${task.id}: fuente de consigna ambigua`);
    if (task.mode === 'recognition') {
      assert.equal(answer.meaningFrom, 'inventory.meaning', `${task.id}: significado sin referencia determinista`);
      if (inventory.get(answer.inventoryId)?.meanings !== undefined) assert.equal(answer.acceptedMeaningsFrom, 'inventory.meanings', `${task.id}: variantes aceptadas sin referencia al campo del catálogo`);
      else assert.notEqual(answer.acceptedMeaningsFrom, 'inventory.meanings', `${task.id}: variante aceptada sin campo de catálogo`);
      assert.equal(task.response, 'written-meaning', `${task.id}: reconocimiento debe recuperar el significado sin pista de etiqueta`);
      assert(!task.prompt.includes(({ masu: '～ます', nai: '～ない', ta: '～た／～だ' })[task.formKey]), `${task.id}: la consigna revela la etiqueta que se pide recuperar`);
      assert(!Object.hasOwn(answer, 'formLabel'), `${task.id}: no pedir una etiqueta declarada como respuesta`);
    } else assert.equal(answer.expectedFrom, 'inventory.forms', `${task.id}: producción no enlaza la forma del inventario`);
  }
}
for (const plan of batch.teaching) {
  const lesson = lessons.get(plan.lessonId);
  assert(lesson && lesson.teachingId === plan.id, `${plan.id}: vínculo de enseñanza/lección inválido`);
  const lessonObjectives = lesson.objectives.map((id) => objectives.get(id)).filter((objective) => objective.modality === 'written-production');
  assert.equal(lessonObjectives.length, 1, `${plan.id}: se esperaba un objetivo de producción para validar ejemplos`);
  for (const example of plan.examples) {
    const [dictionary, form] = example.split('→');
    assert(dictionary && form, `${plan.id}: ejemplo debe usar diccionario→forma: ${example}`);
    assert(batch.inventory.some((item) => item.dictionary === dictionary && item.forms[lessonObjectives[0].formKey] === form), `${plan.id}: forma de ejemplo no corresponde al objetivo desde el inventario: ${example}`);
  }
}
for (const excerpt of batch.citationExcerpts) {
  assert(sources.has(excerpt.sourceRef), `cita sin fuente ${excerpt.sourceRef}`);
  assert(sources.get(excerpt.sourceRef)?.claims.length > 0, `referencia sin claims ${excerpt.sourceRef}`);
}
const iku = inventory.get('verb.n5inf.iku');
assert(iku, 'iku presente');
assert.equal(iku.forms.ta, 'いった', 'debe preservarse el caso obligatorio いく→いった');
assert(batch.scope.excluded.some((x) => x.includes('N5.08.6')));
assert(batch.integrationDependencies.some((x) => x.includes('N5.07')));
assert(batch.integrationDependencies.some((x) => x.includes('F.07')));
assert(batch.integrationDependencies.some((x) => x.includes('F.05')));
assert(lessons.get('batch.n5.inflection.irregular-masu')?.editorialRemainder.includes('compuestos frecuentes'));
assert(lessons.get('batch.n5.inflection.ta')?.editorialRemainder.includes('frases frecuentes'));
console.log(`OK: ${batch.lessons.length} lecciones draft, ${batch.objectives.length} objetivos, ${batch.inventory.length} lexemas, ${batch.tasks.length} tareas; conjugaciones, kana requeridos, glosas, modalidades, enlaces de respuesta y saldos editoriales verificados.`);

const r5Mutations: Array<[string, (copy: Record<string, any>) => void]> = [
  ['objetivo faltante', (copy) => { copy.objectives.pop(); }],
  ['skill de producción incorrecta', (copy) => { copy.objectives.find((x) => x.modality === 'written-production').skill = 'lexical-meaning-retrieval'; }],
  ['respuesta de producción incorrecta', (copy) => { copy.tasks.find((x) => x.mode === 'keyboard-production').response = 'written-meaning'; }],
  ['variante sin referencia revisable', (copy) => { const task = copy.tasks.find((x) => x.answerMap.some((a) => copy.inventory.find((i) => i.id === a.inventoryId)?.meanings)); task.answerMap.find((a) => copy.inventory.find((i) => i.id === a.inventoryId)?.meanings).acceptedMeaningsFrom = 'inventory.meaning'; }],
  ['estado de revisión de variante inválido', (copy) => { copy.inventory.find((x) => x.meanings).meaningReview = 'approved'; }],
];
for (const [label, mutate] of r5Mutations) {
  const mutated = structuredClone(batch);
  mutate(mutated);
  assert.throws(() => assertR5Contract(mutated), `la mutación debe fallar: ${label}`);
}
console.log('OK: cinco mutaciones R5 focales rechazadas (cardinalidad, skill, respuesta y vínculo/estado de revisión de variantes).');

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const teaching = await server.ssrLoadModule('/src/course/teaching.ts');
  const payloads = await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const packageUnit = catalog.didacticUnits.filter(unit => unit.editorialIds.includes('N5.07.1') || unit.editorialIds.includes('N5.08.1'));
  assert.equal(packageUnit.length, 1, 'N5.07/.08 se ofrece como una unidad didáctica de uso');
  const unit = packageUnit[0];
  assert.deepEqual(unit.editorialIds, ['N5.07.1','N5.07.2','N5.07.3','N5.07.4','N5.08.1','N5.08.2','N5.08.3','N5.08.4','N5.08.5']);
  assert.equal(unit.lessons.length, 9, 'un paquete, nueve actividades estables, sin sesión nueva por subtema');
  assert.equal(unit.parts.length, 9);
  for (const lessonId of unit.lessons) {
    const lesson = catalog.lessons.find(value => value.id === lessonId);
    const plan = lesson.payloadLoading === 'deferred'
      ? (await payloads.loadLessonPayload(lessonId))?.teachingPlan
      : teaching.teachingForLesson(lessonId);
    assert(lesson && plan, `${lessonId}: debe enlazar lección real y enseñanza previa`);
    const taught = new Set(plan.steps.flatMap(step => step.introducedObjectiveIds));
    assert(lesson.introducedObjectiveIds.every(id => taught.has(id)), `${lessonId}: enseñanza previa debe presentar cada objetivo de su actividad`);
    assert(lesson.tasks.every(task => task.mode === 'independent' && lesson.introducedObjectiveIds.includes(task.objectiveId)), `${lessonId}: cada tarea es recuperación escrita independiente de un objetivo presentado`);
  }
  const lessonOrder = unit.lessons.map(id => id);
  assert.deepEqual(lessonOrder, [...bridgeBatch.lessons.map(lesson => lesson.id), ...batch.lessons.map(lesson => lesson.id)], 'N5.07 precede N5.08 sin alterar IDs ni orden del paquete');
  const bridgeObjectives = new Set(catalog.objectives.filter(objective => objective.unitId === unit.id).map(objective => objective.id));
  for (const lesson of catalog.lessons.filter(value => value.id.startsWith('batch.n5.inflection.'))) {
    const prior = batch.lessons.find(value => value.id === lesson.id);
    const lessonPayload = await payloads.loadLessonPayload(lesson.id);
    const dictionaryItems = lessonPayload.items.map(item => item.context);
    const priorBridgeLesson = catalog.lessons.find(value => value.reference.startsWith(`${prior.priorEditorialId} ·`));
    const priorPayload = await payloads.loadLessonPayload(priorBridgeLesson.id);
    assert(priorBridgeLesson, `${lesson.id}: referencia N5.07 previa presente`);
    for (const task of lesson.tasks) {
      const objective = catalog.objectives.find(value => value.id === task.objectiveId);
      assert(objective && objective.prerequisites.every(edge => catalog.objectives.some(candidate => candidate.id === edge.objectiveId)), `${task.id}: prerequisitos del grafo resolubles`);
      const matchingPrior = priorBridgeLesson.tasks.filter(candidate => candidate.id.startsWith(prior.priorTaskPrefix) && dictionaryItems.includes(priorPayload.items.find(item => item.id === candidate.itemId)?.context));
      const requiredPriorIds = matchingPrior.map(candidate => candidate.objectiveId);
      assert(requiredPriorIds.every(id => bridgeObjectives.has(id) && objective.prerequisites.some(edge => edge.objectiveId === id && edge.modality === 'written-production' && edge.relation === 'independent-recall')), `${task.id}: mapea lexema al objetivo N5.07 y exige producción independiente previa`);
    }
  }
  const historical = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(historical.status, 'draft', 'el lote conserva estado draft; el validador no registra evidencia de alumno');
  console.log('OK: N5.07/.08 integrados en una unidad y nueve lecciones; planes previos, tareas escritas independientes, correspondencias/prerrequisitos exactos validados en catálogo.');
} finally {
  await server.close();
}
