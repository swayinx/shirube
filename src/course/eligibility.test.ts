import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureAllCatalogStagesLoaded, lessons } from './catalog';
import { evaluateLessonEligibility, getEffectivePrerequisiteLessonIds } from './eligibility';
import { freshSession } from './session';

await ensureAllCatalogStagesLoaded();

test('freshSession(): ninguna lección de N5, N4, N3, N2 ni N1 tiene estado ready', () => {
  const session = freshSession();
  const nonFundamentosStages = new Set(['N5', 'N4', 'N3', 'N2', 'N1']);

  const leaked = lessons
    .filter((lesson) => nonFundamentosStages.has(lesson.stage))
    .filter((lesson) => evaluateLessonEligibility(session, lesson).status === 'ready');

  assert.deepEqual(
    leaked.map((l) => l.id),
    [],
    `No debe haber lecciones ready en N5–N1 con perfil limpio; encontradas: ${leaked.length}`
  );
});

test('freshSession(): solo Fundamentos Paso 1 está activo y el resto de pasos están bloqueados', () => {
  const session = freshSession();
  const firstLesson = lessons[0];
  assert.ok(firstLesson, 'Debe existir una primera lección inicial');
  assert.equal(firstLesson.id, 'lesson-f01-vocales');
  assert.equal(evaluateLessonEligibility(session, firstLesson).status, 'in_progress');
  assert.deepEqual(getEffectivePrerequisiteLessonIds(firstLesson), []);

  const unlockedOthers = lessons
    .slice(1)
    .filter((lesson) => evaluateLessonEligibility(session, lesson).status !== 'locked');

  assert.deepEqual(
    unlockedOthers.map((l) => `${l.stage}:${l.id}`),
    [],
    'Todas las lecciones posteriores a Fundamentos Paso 1 deben iniciar bloqueadas'
  );
});
