import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { versionTeachingPlans } from './lib/content-teaching-revisions.mjs';
import { createServer } from './lib/check-server.mjs';

const historical = JSON.parse(execFileSync('git', ['show', '29d8fad:src/course/content-batches.generated.json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }));
const current = JSON.parse(await readFile('src/course/content-batches.generated.json', 'utf8'));
const expanded = structuredClone(current);
versionTeachingPlans(historical, expanded);
const changed = expanded.teachingPlans.flatMap(plan => plan.steps.map(step => ({ plan, step })))
  .filter(({ step }) => step.previousRevisions?.length);
assert.ok(changed.length, 'La ampliación/corrección histórica debe producir pasos versionados.');
assert.ok(changed.some(({ plan, step }) => {
  const previous = historical.teachingPlans.find(value => value.lessonId === plan.lessonId)?.steps.find(value => step.previousRevisions.some(revision => revision.id === value.id));
  return previous && (JSON.stringify(previous.introducedObjectiveIds) !== JSON.stringify(step.introducedObjectiveIds) || JSON.stringify(previous.paragraphs) !== JSON.stringify(step.paragraphs) || JSON.stringify(previous.itemIds) !== JSON.stringify(step.itemIds));
}), 'La fixture incluye contenido u objetivos previos que ahora requieren otra presentación.');
const historicalObjectivesAdded = changed.reduce((count, { plan, step }) => {
  const previous = step.previousRevisions.find(revision => historical.teachingPlans.find(value => value.lessonId === plan.lessonId)?.steps.some(old => old.id === revision.id));
  return count + (previous ? step.introducedObjectiveIds.filter(id => !previous.introducedObjectiveIds.includes(id)).length : 0);
}, 0);
assert.ok(historicalObjectivesAdded > 0, 'La ampliación histórica añadió objetivos a pasos que ya existían.');
assert.deepEqual(versionTeachingPlans(historical, structuredClone(current)).teachingPlans, expanded.teachingPlans, 'La revisión es determinista.');
assert.deepEqual(versionTeachingPlans(expanded, structuredClone(expanded)), expanded, 'Sin cambios conserva IDs y contrato.');
const replayed = structuredClone(current);
versionTeachingPlans(expanded, replayed);
assert.deepEqual(replayed.teachingPlans, expanded.teachingPlans, 'Regenerar desde IDs base conserva IDs versionados y mappings históricos.');
assert.equal(JSON.stringify(versionTeachingPlans(expanded, structuredClone(current)).teachingPlans), JSON.stringify(expanded.teachingPlans), 'Replay repetido conserva byte-identidad.');
const newStepArtifact = structuredClone(expanded);
const newStepPlan = newStepArtifact.teachingPlans.find(plan => plan.lessonId === expanded.teachingPlans[0].lessonId);
newStepPlan.steps.push({ ...structuredClone(newStepPlan.steps[0]), id: `${newStepPlan.lessonId}.new-step`, title: 'Paso añadido de fixture', introducedObjectiveIds: [] });
versionTeachingPlans(expanded, newStepArtifact);
assert.ok(newStepPlan.previousIntroducedObjectiveIds?.length, 'Añadir un paso conserva el denominador histórico para fallback legacy.');
const correctionFixture = structuredClone(current);
const correctedItemId = correctionFixture.teachingPlans.flatMap(plan => plan.steps.flatMap(step => step.itemIds))[0];
correctionFixture.items.find(item => item.id === correctedItemId).reading += '-correction-fixture';
const corrected = versionTeachingPlans(current, correctionFixture);
assert.ok(corrected.teachingPlans.some(plan => plan.steps.some(step => step.itemIds.includes(correctedItemId) && step.previousRevisions?.length)), 'Corregir una lectura mostrada revisa el paso asociado.');

const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const { lessons } = await server.ssrLoadModule('/src/course/catalog.ts');
  const session = await server.ssrLoadModule('/src/course/session.ts');
  const runtime = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const lesson = lessons.find(value => value.id === changed[0].plan.lessonId);
  assert.ok(lesson?.tasks.length, 'La muestra usa una lección y tareas reales del catálogo.');
  let active = session.openLesson(session.freshSession(), lesson.id);
  active = session.advanceTeaching(active);
  const before = JSON.parse(JSON.stringify(active));
  const paused = session.openLesson(active, 'demo.vowels');
  const resumed = session.openLesson(session.decodeSession(JSON.parse(JSON.stringify(paused))), lesson.id);
  assert.equal(resumed.round, before.round);
  assert.equal(resumed.introStepId, before.introStepId);
  assert.deepEqual(resumed.viewedTeachingStepIds, before.viewedTeachingStepIds);
  assert.deepEqual(resumed.attempts, before.attempts, 'La reanudación de Session real conserva los eventos append-only.');
  const previousPlan = historical.teachingPlans.find(value => value.lessonId === lesson.id);
  const revisedFixture = { ...before, phase: 'practice', introStepId: previousPlan.steps.at(-1).id,
    viewedTeachingStepIds: previousPlan.steps.map(step=>step.id) };
  const revisedPlan = expanded.teachingPlans.find(value => value.lessonId === lesson.id);
  if (revisedPlan) {
    const migrated = session.migrateTeachingCursor(lesson.id, revisedFixture, revisedPlan);
    assert.equal(migrated.phase, 'intro', 'Una revisión mientras practica vuelve explícitamente a la enseñanza.');
    assert.ok(!migrated.viewedTeachingStepIds?.includes(migrated.introStepId), 'El contenido revisado no cuenta como visto.');
    for (const field of ['answer', 'taskIndex', 'round', 'attempts', 'presentations']) assert.deepEqual(migrated[field], revisedFixture[field], `La revisión conserva ${field}.`);
    const livePlan = (await server.ssrLoadModule('/src/course/teaching-index.ts')).teachingIndexForLesson(lesson.id);
    assert.ok(livePlan?.steps.some(step => step.previousRevisions?.length), 'La prueba requiere el índice histórico regenerado, sin omitir el decoder real.');
    {
      const historicalPlan = historical.teachingPlans.find(value => value.lessonId === lesson.id);
      const oldStepIds = historicalPlan.steps.map(step => step.id);
      const legacyPresentation = { ...session.freshSession(), started: true, lessonIndex: (await server.ssrLoadModule('/src/course/catalog-runtime.ts')).lessonIndexById.get(lesson.id), phase: 'practice',
        answer: 'draft-preservado', taskIndex: 1, round: 7, attempts: before.attempts,
        presentations: [{ id: 'historical-presentation', at: '2026-10-21T00:00:00.000Z', lessonId: lesson.id,
          objectiveIds: [...new Set(historicalPlan.steps.flatMap(step => step.introducedObjectiveIds))], source: 'lesson-introduction', teachingStepIds: oldStepIds }] };
      assert.deepEqual(session.decodeSession(JSON.parse(JSON.stringify(legacyPresentation))).presentations, legacyPresentation.presentations, 'La presentación histórica conserva fecha, IDs y objetivos antiguos.');
      let reintroduced = { ...legacyPresentation, phase: 'intro', introStepId: migrated.introStepId, viewedTeachingStepIds: migrated.viewedTeachingStepIds,
        teachingRevisionPending: true, feedback: null };
      const oldCount = reintroduced.presentations.length;
      for (let index = 0; index < livePlan.steps.length; index++) {
        if (reintroduced.viewedTeachingStepIds?.includes(livePlan.steps[index].id)) continue;
        reintroduced = session.advanceTeaching(reintroduced, livePlan);
      }
      assert.equal(reintroduced.phase, 'practice', JSON.stringify({lessonId:lesson.id,cursor:reintroduced.introStepId,viewed:reintroduced.viewedTeachingStepIds,required:livePlan.steps.map(step=>step.id),expanded:revisedPlan.steps.map(step=>step.id)}));
      assert.equal(reintroduced.presentations.length, oldCount + 1, 'Ver el contenido revisado crea una presentación fechada; migrar no lo hace.');
      assert.equal(reintroduced.taskIndex, legacyPresentation.taskIndex);
      assert.equal(reintroduced.round, legacyPresentation.round);
      assert.equal(reintroduced.answer, legacyPresentation.answer);
      assert.deepEqual(session.decodeSession(JSON.parse(JSON.stringify(reintroduced))).presentations, reintroduced.presentations, 'Los eventos históricos y la nueva presentación completa validan juntos.');
      const replay = session.beginLessonPractice({...reintroduced, phase: 'intro'}, livePlan);
      assert.deepEqual(session.decodeSession(JSON.parse(JSON.stringify(replay))).presentations, replay.presentations, 'Repetir la presentación no invalida eventos anteriores.');
      const withoutStepIds=structuredClone(legacyPresentation);
      delete withoutStepIds.presentations[0].teachingStepIds;
      assert.deepEqual(session.decodeSession(withoutStepIds).presentations, withoutStepIds.presentations, 'La presentación explícita anterior sin cursor conserva objetivos históricos.');
    }
  }
  const liveTeaching = (await server.ssrLoadModule('/src/course/teaching-index.ts')).teachingIndexForLesson(lesson.id);
  if (liveTeaching?.steps.length >= 3) {
    const steps = liveTeaching.steps.slice(0, 3).map((step, index) => index > 0
      ? { ...step, previousRevisions: [{ id: `old-step-${index + 1}`, introducedObjectiveIds: step.introducedObjectiveIds }] }
      : step);
    const plan = { steps };
    const historicalSession = { ...session.freshSession(), started: true, lessonIndex: runtime.lessonIndexById.get(lesson.id), phase: 'practice',
      introStepId: 'old-step-3', viewedTeachingStepIds: [steps[0].id, 'old-step-2'], answer: 'borrador', taskIndex: 1, round: 9,
      feedback: 'wrong', attempts: [{ id: 'old-attempt', at: '2026-10-21T00:00:00.000Z', lessonId: lesson.id, taskId: lesson.tasks[1].id, itemId: lesson.tasks[1].itemId,
        kind: lesson.tasks[1].kind, mode: lesson.tasks[1].mode, answer: 'respuesta anterior', outcome: 'wrong', assisted: false, correction: false, round: 9 }],
      presentations: [{ id: 'old-intro', at: '2026-10-20T00:00:00.000Z', lessonId: lesson.id, objectiveIds: steps[0].introducedObjectiveIds, source: 'lesson-introduction', teachingStepIds: [steps[0].id] }] };
    const migrated = session.migrateTeachingCursor(lesson.id, historicalSession, plan);
    assert.equal(migrated.introStepId, steps[1].id, 'Si los pasos 2 y 3 cambiaron, se reabre primero el 2.');
    assert.equal(migrated.phase, 'intro');
    assert.equal(migrated.feedback, null);
    for (const field of ['answer', 'taskIndex', 'round', 'attempts', 'presentations']) assert.deepEqual(migrated[field], historicalSession[field], `Migrar revisión conserva ${field}.`);
    const otherLesson = lessons.find(value => value.id !== lesson.id);
    if (otherLesson) assert.equal(session.openLesson(migrated, otherLesson.id).teachingRevisionPending, undefined, 'La marca de revisión no pasa a otra lección.');
    let shown = migrated;
    shown = session.advanceTeaching(shown, plan);
    shown = session.advanceTeaching(shown, plan);
    assert.equal(shown.phase, 'practice');
    assert.equal(shown.presentations.length, historicalSession.presentations.length + 1, 'La presentación nueva nace al completar la explicación.');
    assert.deepEqual(shown.presentations.at(-1).objectiveIds, [...new Set(steps.flatMap(step => step.introducedObjectiveIds))]);
    assert.equal(shown.taskIndex, historicalSession.taskIndex);
    assert.equal(shown.round, historicalSession.round);
  }
  console.log(`OK: ${changed.length} pasos históricos versionados (${historicalObjectivesAdded} objetivos añadidos); revisión de lectura y reanudación Session v1 real verificadas.`);
} finally { await server.close(); }
