import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const path = new URL('../src/course/n2-register-inference-batch.json', import.meta.url);
const batch = JSON.parse(await readFile(path, 'utf8'));
const expected = ['N2.01.1', 'N2.01.3', 'N2.01.5', 'N2.02.2', 'N2.02.3', 'N2.04.1', 'N2.04.2'];
const criteria = ['contenido', 'evidencia', 'registro'];

function validate(value) {
  assert.equal(value.status, 'draft-isolated');
  assert.equal(value.contract.taskKind, 'open-response');
  assert.deepEqual(value.contract.response, { language: 'ja', system: 'free-text', input: 'keyboard' });
  assert.match(value.contract.attempt, /one response.*one objectiveId/);
  assert.match(value.contract.evaluation, /submitted-for-review.*human rubric.*no automatic mastery/i);
  assert.deepEqual(value.contract.rubricCriteria, criteria);
  assert.equal(value.tasks.length, expected.length, 'Debe haber exactamente siete observaciones.');
  assert.deepEqual(value.tasks.map(task => task.objectiveId), expected, 'Solo los siete IDs autorizados, en orden T1–T7.');
  assert.equal(new Set(value.tasks.map(task => task.objectiveId)).size, value.tasks.length, 'Un objetivo/ID por tarea, sin duplicados.');
  assert.equal(new Set(value.tasks.map(task => task.taskId)).size, value.tasks.length, 'Cada tarea tiene ID estable único.');

  for (const task of value.tasks) {
    assert.ok(task.taskId && task.objectiveId && task.source && task.objective);
    assert.ok(task.priorTeaching.status === 'gate-pending' && task.priorTeaching.required && task.priorTeaching.evidence);
    assert.ok(typeof task.stimulus === 'string', `${task.objectiveId}: stimulus debe existir como campo`);
    assert.ok(task.response && task.rubric && task.variantLimit && task.status && task.gate);
    assert.deepEqual(Object.keys(task.rubric).sort(), [...criteria].sort(), `${task.objectiveId}: rúbrica separa los tres criterios`);
    for (const criterion of criteria) assert.ok(task.rubric[criterion].trim(), `${task.objectiveId}: criterio ${criterion} vacío`);
    assert.doesNotMatch(task.response, /segunda respuesta|segundo intento|otra respuesta/i, `${task.objectiveId}: no permite un intento/respuesta adicional`);
    assert.equal(task.status === 'pending-content', task.stimulus.trim() === '', `${task.objectiveId}: pendiente no se presenta como cubierto y viceversa`);
    assert.equal(task.status === 'pending-content', task.gate.includes('original-japanese-stimulus'), `${task.objectiveId}: gate de estímulo debe reflejar contenido pendiente`);
    assert.ok(task.gate.startsWith('hold-until-'), `${task.objectiveId}: no puede habilitarse sin gates`);
    assert.match(task.response, /una sola|un correo|un mensaje|un envío|una respuesta/i, `${task.objectiveId}: declarar una sola producción/respuesta`);
  }

  const objection = value.tasks.find(task => task.objectiveId === 'N2.02.2');
  assert.match(objection.variantLimit, /no acredita N2\.02\.4/i, 'Reconocer objeción no acredita producción de desacuerdo.');
  assert.match(objection.rubric.registro, /no se juzga/i, 'T4 es receptiva; el estímulo no se confunde con producción.');
  const t6 = value.tasks.find(task => task.objectiveId === 'N2.04.1');
  const t7 = value.tasks.find(task => task.objectiveId === 'N2.04.2');
  assert.notEqual(t6.taskId, t7.taskId);
  assert.notEqual(t6.stimulus, t7.stimulus);
  assert.match(t6.variantLimit, /No acredita N2\.04\.2/);
  assert.match(t7.variantLimit, /distintos de N2\.04\.1/);
  assert.deepEqual(value.publication, { runtimeIntegrated: false, qa: false, humanLanguageReview: false, published: false, coverageClaim: false });
}

validate(batch);

// Negativos de riesgo: IDs duplicados, segundo intento oculto, estímulo ausente,
// criterio omitido, borrador declarado cubierto y gate eliminado.
const duplicateId = structuredClone(batch);
duplicateId.tasks[1].objectiveId = duplicateId.tasks[0].objectiveId;
assert.throws(() => validate(duplicateId));
const duplicateAttempt = structuredClone(batch);
duplicateAttempt.tasks[6].response += ' Además, redacta una segunda respuesta para N2.04.1.';
assert.throws(() => validate(duplicateAttempt), /intento\/respuesta adicional/);
const missingStimulus = structuredClone(batch);
missingStimulus.tasks[0].stimulus = undefined;
assert.throws(() => validate(missingStimulus));
const missingCriterion = structuredClone(batch);
delete missingCriterion.tasks[0].rubric.evidencia;
assert.throws(() => validate(missingCriterion));
const falseCoverage = structuredClone(batch);
falseCoverage.tasks[2].status = 'draft';
assert.throws(() => validate(falseCoverage));
const removedGate = structuredClone(batch);
removedGate.tasks[4].gate = 'ready';
assert.throws(() => validate(removedGate));

console.log('OK: 7 IDs exactos y únicos, una respuesta/objetivo por tarea, rúbrica completa, estímulos y gates coherentes; negativos de duplicación, segundo intento, estímulo, criterio, falsa cobertura y gate rechazados.');
