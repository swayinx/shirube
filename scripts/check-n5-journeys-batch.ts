import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const source = await read('src/course/n5-journeys-action-place-batch.json');
const [payloadIndex, catalogIndex] = await Promise.all([
  read('src/course/lesson-payloads/index.json'), read('src/course/n5-small-catalog-metadata.json'),
]);
const sourceIds = new Set<string>(source.sourceRefs.map(value => value.id));
const objectives = new Map<string, Record<string, any>>(source.objectives.map(value => [value.id, value]));
const tasks = source.lessons.flatMap(lesson => lesson.tasks);
assert.equal(source.integrationStatus, 'integrated');
assert.deepEqual(source.editorialIds, ['N5.09.1','N5.09.2','N5.09.3','N5.09.4','N5.10.1']);
assert.equal(source.lexemes.length, 4, 'solo cuatro lexemas de apoyo nuevos');
assert.equal(source.lessons.length, 2, 'paquete integrado en dos lecciones cohesivas');
assert.equal(tasks.length, 6, 'una recuperación por función, origen y límite separados');
assert.ok(source.sourceRefs.some(ref => ref.url.endsWith('Grammar_all.pdf')));
assert.ok(source.sourceRefs.some(ref => ref.title.includes('Can-do 35')));
assert.ok(source.lexemes.every(lexeme => sourceIds.has(lexeme.sourceRef) && lexeme.review.status === 'pending'));
for (const task of tasks) {
  const objective = objectives.get(task.objectiveId);
  assert.ok(objective, `${task.id}: objetivo fuente ausente`);
  assert.equal(objective.itemId, task.itemId);
  assert.ok(source.items.some(item => item.id === task.itemId));
  assert.ok(task.acceptedAnswers.every(answer => answer === task.answer));
  assert.equal(task.mode, 'independent');
  assert.deepEqual(task.responseSpec, { language: 'ja', system: 'hiragana', input: 'keyboard' });
  assert.ok(sourceIds.has(task.sourceRef));
  if (task.lexemeId) assert.ok(source.lexemes.some(lexeme => lexeme.id === task.lexemeId), `${task.id}: lexemeId no enlazado`);
  else assert.match(task.prompt, /ほん = libro; よみます = leer/u, `${task.id}: lexemas solo en consigna deben llevar glosa accesible`);
  assert.ok(objective.prerequisites.length > 0, `${objective.id}: sin kana prerequisites`);
  assert.ok(objective.prerequisites.every(dep => dep.objectiveId.startsWith('obj.kana.') && dep.modality === 'reading' && dep.relation === 'independent-recall'));
  const indexObjective = catalogIndex.objectives.find(value => value.id === objective.id);
  assert.ok(indexObjective, `${objective.id}: gate ausente del índice síncrono`);
  for (const dep of objective.prerequisites) assert.ok(indexObjective.prerequisites.some(value => value.objectiveId === dep.objectiveId), `${objective.id}: gate no proyectado: ${dep.objectiveId}`);
  const payloadRef = payloadIndex.payloads[task.lessonId ?? source.lessons.find(lesson => lesson.tasks.includes(task)).id];
  assert.ok(payloadRef, `${task.id}: payload diferido ausente`);
  const payloadPath = `src/course/${payloadRef.path.replace(/^\.\//u, '')}`;
  const payload = await read(payloadPath);
  assert.equal(createHash('sha256').update(await readFile(payloadPath)).digest('hex'), payloadRef.sha256);
  const projected = payload.tasks.find(value => value.id === task.id);
  assert.ok(projected, `${task.id}: tarea ausente en payload`);
  assert.deepEqual(projected.acceptedAnswers, task.acceptedAnswers);
}
const answerByTask = Object.fromEntries(tasks.map(task => [task.id, task.answer]));
assert.equal(answerByTask['task.n5journey.destination-ni'], 'に');
assert.equal(answerByTask['task.n5journey.transport'], 'で');
assert.equal(answerByTask['task.n5journey.action-place'], 'で');
assert.equal(answerByTask['task.n5journey.spatial-origin'], 'から');
assert.equal(answerByTask['task.n5journey.spatial-limit'], 'まで');
assert.notEqual(answerByTask['task.n5journey.destination-ni'], answerByTask['task.n5journey.transport'], 'destino no se puntúa como medio');
assert.notEqual(objectives.get(tasks.find(task => task.id === 'task.n5journey.transport').objectiveId)?.id, objectives.get(tasks.find(task => task.id === 'task.n5journey.action-place').objectiveId)?.id, 'medio y lugar de acción permanecen como objetivos distintos aunque compartan で');
assert.notEqual(tasks.find(task => task.id === 'task.n5journey.transport').stimulus, tasks.find(task => task.id === 'task.n5journey.action-place').stimulus, 'negativo: mismo で no confunde los contextos de transporte y actividad');
assert.ok(!source.editorialIds.includes('N5.09.5') && !source.editorialIds.includes('N5.09.6'));
console.log('N5 trayectos/lugar: 2 lecciones, 6 objetivos/tareas, 4 lexemas, fuentes→gates→payload/hash y negativos funcionales OK.');
